import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { works, episodes } from '../src/lib/editions.mjs';
import { serve } from './serve.mjs';

const guides = JSON.parse(readFileSync('src/data/guides.json'));
const { origin, close } = await serve('dist');
const waitForLayout = (p) =>
  p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
const size = (width) => ({ width, height: width === 320 ? 640 : width <= 430 ? 844 : 900 });
const homes = ['/', '/zh/'];
const pages = [...homes, ...works.map((w) => w.path), '/404.html'];
const series = episodes.length > 0;

async function run(engine) {
  const browser = await engine.launch();
  const count = {
    engine: engine.name(),
    version: browser.version(),
    layouts: 0,
    zoom: 0,
    reads: 0,
    chapters: 0,
    back: 0,
    deep: 0,
  };
  const problems = [];
  try {
    const ctx = await browser.newContext({ baseURL: origin, serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      problems.push('unexpected outbound request');
      return route.abort();
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => problems.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) problems.push(r.status() + ' ' + r.url());
    });
    const go = async (path) => {
      const r = await p.goto(path);
      assert.equal(r.status(), 200);
      await waitForLayout(p);
    };
    const click = async (selector, path) => {
      await p.locator(selector).click();
      await p.waitForURL(origin + path);
      await waitForLayout(p);
    };
    const check = async (label) => {
      await waitForLayout(p);
      const issues = await p.evaluate(() => {
        const rect = (e) => e?.getBoundingClientRect();
        const get = (s) => rect(document.querySelector(s));
        const overlap = (a, b) =>
          a &&
          b &&
          Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1 &&
          Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1;
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) errors.push('width');
        for (const [a, b] of [
          ['.brand', '.tools'],
          ['.word', '.sign'],
          ['.identity', '.fruit'],
          ['.writing', '.guide-list'],
          ['.byline', 'h1'],
          ['.credit', '.scope'],
        ]) {
          if (overlap(get(a), get(b))) errors.push(a + ' and ' + b);
        }
        for (const row of document.querySelectorAll('.row')) {
          const title = rect(row.querySelector('.game span')),
            version = rect(row.querySelector('.version')),
            alt = rect(row.querySelector('.alt,.mono'));
          if (overlap(title, version) || overlap(title, alt) || overlap(alt, version))
            errors.push('game version or language');
        }
        for (const n of document.querySelectorAll('.chapter'))
          if (overlap(rect(n.firstElementChild), rect(n.lastElementChild))) errors.push('timestamp');
        for (const n of document.querySelectorAll(
          'a:not(.skip),summary,button:not([hidden]),.sign,.fruit,h1,.chapter,.words',
        )) {
          const r = rect(n);
          if (r.width && (r.right > innerWidth + 1 || r.left < -1)) errors.push('edge ' + n.className);
        }
        for (const face of document.fonts) if (face.status === 'error') errors.push('font error ' + face.family);
        if (
          document.querySelector('.word,.brand') &&
          ![...document.fonts].some((f) => f.family === 'News' && f.style === 'italic' && f.status === 'loaded')
        )
          errors.push('wordmark');
        if (
          document.querySelector('article,.sign') &&
          ![...document.fonts].some((f) => f.family === 'Wen' && f.status === 'loaded')
        )
          errors.push('Wen');
        if (
          document.querySelector('.article-name') &&
          ![...document.fonts].some((f) => f.family === 'Song' && f.status === 'loaded')
        )
          errors.push('Song');
        return [...new Set(errors)];
      });
      assert.deepEqual(issues, [], label + ' ' + JSON.stringify(issues));
    };
    for (const path of pages) {
      await go(path);
      for (const width of [320, 390, 720, 820, 821, 1024, 1440]) {
        await p.setViewportSize(size(width));
        for (const tone of ['light', 'dark']) {
          await p.emulateMedia({ colorScheme: tone });
          await check(path + ' ' + width + ' ' + tone);
          const bg = await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
          assert.equal(bg, tone === 'dark' ? 'rgb(32, 30, 28)' : 'rgb(251, 249, 243)');
          count.layouts++;
        }
        if ([320, 390, 720].includes(width)) {
          for (const zoom of [150, 200]) {
            await p.evaluate((z) => (document.documentElement.style.fontSize = z + '%'), zoom);
            await check(path + ' ' + width + ' zoom ' + zoom);
            count.zoom++;
          }
          await p.evaluate(() => document.documentElement.style.removeProperty('font-size'));
        }
      }
    }
    await p.emulateMedia({ colorScheme: 'light' });
    for (const width of [390, 1440]) {
      await p.setViewportSize(size(width));
      for (const home of homes) {
        const en = home === '/',
          pair = en ? '/zh/' : '/';
        await go(home);
        assert.deepEqual(
          await p
            .locator('.row')
            .evaluateAll((rows) =>
              rows.map((row) => [
                row.querySelector('.game').href,
                row.querySelector('.alt')?.href || '',
                row.querySelector('.game span').textContent,
                row.querySelector('.version').textContent,
              ]),
            ),
          guides
            .filter((g) => !en || g.en)
            .map((g) => {
              const a = en ? g.en : g.zh;
              return [a.url, (en ? g.zh : g.en)?.url || '', a.name, a.version];
            }),
        );
        assert.equal(await p.locator('.fruit svg').getAttribute('viewBox'), '0 0 365 290');
        await click('[data-switch]', pair);
        await click('[data-switch]', home);
        if (series) {
          const details = p.locator('#scripts');
          assert(!(await details.evaluate((n) => n.open)));
          const pos = await p
            .locator('.row')
            .first()
            .evaluate((el) => el.offsetTop);
          await p.focus('#scripts summary');
          await p.keyboard.press('Enter');
          await p.waitForURL(origin + home + '#scripts');
          await check('open ' + home + ' ' + width);
          const newY = await p
            .locator('.row')
            .first()
            .evaluate((el) => el.offsetTop);
          assert(width > 820 ? pos === newY : newY > pos);
          await click('[data-switch]', pair + '#scripts');
          assert(await details.evaluate((n) => n.open));
          await click('[data-switch]', home + '#scripts');
          await click('#scripts summary', home);
          assert(!(await details.evaluate((n) => n.open)));
        }
        for (const w of works) {
          await go(home);
          if (w.series) await click('#scripts summary', home + '#scripts');
          const target = w.path + (en ? '?from=en' : '');
          await click('a[href="' + target + '"]', target);
          assert.equal(await p.locator('html').getAttribute('lang'), 'zh-CN');
          assert.equal(await p.locator('#heading').textContent(), w.title);
          assert.equal(await p.locator('.brand').getAttribute('href'), home);
          const body = await p.locator('#text .words').allTextContents();
          assert(
            body.length === w.blocks.length && body.every((t, i) => t === w.blocks[i].text),
            'Text or structure changed at ' + w.path,
          );
          const returnPath = home + (w.series ? '#scripts' : '');
          await p.goBack();
          await p.waitForURL(origin + returnPath);
          await waitForLayout(p);
          if (w.series) assert(await p.locator('#scripts').evaluate((n) => n.open));
          count.back++;
          await p.goForward();
          await p.waitForURL(origin + target);
          await click('footer .return', returnPath);
          if (w.series) assert(await p.locator('#scripts').evaluate((n) => n.open));
          count.reads++;
        }
      }
      for (const w of works) {
        await go(w.path);
        const toc = p.locator('.toc');
        await p.click('.toc summary');
        await p.keyboard.press('Escape');
        assert(!(await toc.evaluate((e) => e.open)));
        const heads = w.blocks.filter((b) => b.level);
        for (const h of heads) {
          await p.evaluate(() => scrollTo(0, 0));
          await p.click('.toc summary');
          await click('.toc a[href="#' + h.id + '"]', w.path + '#' + h.id);
          assert(!(await toc.evaluate((e) => e.open)));
          const y = await p.locator('#' + h.id).evaluate((e) => e.getBoundingClientRect().top);
          assert(y >= -1 && y < size(width).height - 60, 'Chapter out of view ' + w.slug + ' ' + h.id);
          count.chapters++;
        }
        await click('footer a[href="#top"]', w.path + '#top');
        assert.equal(await p.evaluate(() => scrollY), 0);
        const h = heads[Math.floor(heads.length / 2)];
        await go('/zh/');
        await go(w.path + '#' + h.id);
        const y = await p.locator('#' + h.id).evaluate((e) => e.getBoundingClientRect().top);
        assert(y >= -1 && y < size(width).height - 60, 'Direct link missed ' + w.slug + ' ' + h.id + ' ' + y);
        count.deep++;
        if (w.series) {
          assert.deepEqual(
            await p.locator('.moment').evaluateAll((els) => els.map((a) => a.href)),
            heads.map((b) => w.url + '?t=' + b.at),
          );
          assert.equal(await p.locator('.source').getAttribute('href'), w.url);
          const expectedLinks = await p
            .locator('[data-reading]')
            .evaluateAll((all) => all.map((a) => a.getAttribute('href')));
          for (const [index, href] of expectedLinks.entries()) {
            await go(w.path + '?from=en');
            const u = new URL(href, origin);
            u.search = '?from=en';
            const link = p.locator('[data-reading]').nth(index);
            assert.equal(await link.evaluate((e) => e.href), u.href);
            await link.click();
            await p.waitForURL(u.href);
            await waitForLayout(p);
            assert.equal(await p.locator('.brand').getAttribute('href'), '/');
          }
        } else assert.equal(await p.locator('.byline time').getAttribute('datetime'), w.writtenOn);
      }
    }
    if (works.length) {
      // Readers may have neither of the preferred local numeral fonts.
      await p.setViewportSize(size(320));
      const reading = origin + works[0].path;
      const noLocalFonts = async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(/local\([^)]*\)/g, 'local("Carambi Missing Test Font")');
        await route.fulfill({ response, body });
      };
      await p.route(reading, noLocalFonts);
      await go('/zh/');
      await go(works[0].path);
      await check('no local numeral fonts');
      assert(
        await p.evaluate(async () =>
          (await document.fonts.load('20px Figures', '0123456789')).some((face) => face.status === 'loaded'),
        ),
      );
      await p.unroute(reading, noLocalFonts);
      await p.setViewportSize(size(1440));

      await go('/zh/');
      await go(works[0].path);
      await p.click('.tone');
      await p.goBack();
      await p.waitForURL(origin + '/zh/');
      await waitForLayout(p);
      assert.equal(await p.locator('html').getAttribute('data-tone'), 'dark');
      await go(works[0].path);
      await click('.brand', '/zh/');
      assert.equal(await p.locator('html').getAttribute('data-tone'), 'dark');
    }
    assert.deepEqual(problems, []);
    console.log(JSON.stringify(count));
  } finally {
    await browser.close();
  }
}
try {
  for (const engine of [chromium, webkit]) await run(engine);
} finally {
  close();
}
