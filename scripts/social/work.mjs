import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { works } from '../../src/lib/editions.mjs';
import { cardPath, caption } from '../../src/lib/share.mjs';

const inputs = [
  ['Mark', 'public/fonts/carambi.woff2', 'italic', '200 800'],
  ['Wen', 'content/fonts/LXGWWenKai-Regular-subset.woff2', 'normal', '400'],
  ['Song', 'content/fonts/NotoSerifSC-subset.woff2', 'normal', '200 900'],
  [
    'Latin',
    'node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-normal.woff2',
    'normal',
    '200 800',
  ],
];

export async function renderWorkCards(dir) {
  if (!works.length) return;
  const style = await readFile('scripts/social/work.css', 'utf8');
  const fruit = await readFile('src/fruit.svg', 'utf8');
  const fontCSS = await Promise.all(
    inputs.map(
      async ([family, src, slant, weight]) =>
        '@font-face{font-family:' +
        family +
        ';src:url(data:font/woff2;base64,' +
        (await readFile(src)).toString('base64') +
        ');font-weight:' +
        weight +
        ';font-style:' +
        slant +
        '}',
    ),
  );
  await mkdir(new URL('social/works/', dir), { recursive: true });
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
      offline: true,
    });
    await p.setContent(
      '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>' +
        fontCSS.join('') +
        style +
        '</style><body><header><i>Carambi</i>' +
        fruit +
        '</header><h1></h1><footer><strong></strong><span></span></footer></body></html>',
    );
    for (const work of works) {
      const { title, by } = work;
      const layout = await p.evaluate(
        async ({ title, by, credit }) => {
          const h = document.querySelector('h1');
          const foot = document.querySelector('footer');
          foot.querySelector('strong').textContent = by;
          foot.querySelector('span').textContent = credit;
          // Break at a clause boundary outside quoted titles.
          const plain = title.replace(/《[^《》]*》/gu, (part) => ' '.repeat(part.length));
          const split = plain.indexOf('：');
          const comma = plain.indexOf('，');
          const cut = split > 0 ? split : comma > 0 ? comma : -1;
          const clauses =
            cut > 0 && cut < title.length - 1 ? [title.slice(0, cut + 1), title.slice(cut + 1)] : [title];
          h.replaceChildren();
          for (const clause of clauses) {
            const line = document.createElement('span');
            for (const word of clause.split(/(《[^《》]+》|[A-Za-z]+(?:[-’'][a-zA-Z]+)*)/gu)) {
              if (word.startsWith('《') || /^[a-z]/i.test(word)) {
                const bundle = document.createElement('b');
                bundle.textContent = word;
                line.append(bundle);
              } else line.append(word);
            }
            h.append(line);
          }
          await Promise.all([...document.fonts].map((font) => font.load()));
          await document.fonts.ready;
          const range = document.createRange();
          for (const maxLines of new Set([clauses.length, 2, 3])) {
            for (let size = maxLines === 1 ? 110 : 84; size >= 58; --size) {
              h.style.fontSize = size + 'px';
              const lineHeight = parseFloat(getComputedStyle(h).lineHeight);
              if (h.clientHeight > Math.round(lineHeight * maxLines) || h.clientHeight > 269) continue;
              if (h.scrollWidth > 1032 || foot.scrollWidth > 1032 || foot.scrollHeight > 74) continue;
              if ([...foot.children].some((e) => e.getBoundingClientRect().height > 74)) continue;
              range.selectNodeContents(h);
              const box = range.getBoundingClientRect();
              if (box.x < 68 || box.right > 1132 || box.top < 189 || box.bottom > 484) continue;
              if (
                document.documentElement.scrollWidth !== 1200 ||
                document.documentElement.scrollHeight !== 630
              )
                continue;
              return {
                size,
                lines: Math.round(h.clientHeight / lineHeight),
                title: h.textContent,
                credit: foot.querySelector('span').textContent,
                by: foot.querySelector('strong').textContent,
              };
            }
          }
          throw new Error('Card title or byline does not fit: ' + title);
        },
        { title, by, credit: caption(work) },
      );
      assert.equal(layout.title, title);
      assert.equal(layout.by, by);
      assert.equal(layout.credit, caption(work));
      const dest = fileURLToPath(new URL(cardPath(work), dir));
      await p.screenshot({ path: dest, type: 'png' });
      console.info('[card]', work.slug, layout.size + 'px', layout.lines, 'line(s)');
    }
  } finally {
    await browser.close();
  }
}
