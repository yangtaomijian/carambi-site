import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSource, assets, files } from './boundary.mjs';
import {
  works,
  published,
  fonts,
  fontRoot,
  digest,
  catalog,
  videoOf,
  sections,
  counterpart,
  clipsOf,
  episodes,
} from '../src/lib/editions.mjs';
import { cardPath, cardAlt } from '../src/lib/share.mjs';

checkSource();
const cards = works.map(cardPath);
assert.equal(new Set(cards).size, works.length);
for (const path of cards) assert.match(path, /^social\/works\/[a-z0-9-]+-[0-9a-f]{12}\.png$/);
const origin = 'https://carambi.com';
const dir = 'dist';
const bytes = (p) => readFileSync(dir + '/' + p);
const html = (p) => bytes(p).toString('utf8');
const pageFor = (p) => (p.endsWith('/') ? p.slice(1) + 'index.html' : p.slice(1));
const pages = ['/', '/zh/', catalog, ...works.map((w) => w.path), '/404.html'];
const rendered = files(dir);
const latin = ['newsreader-latin-standard-normal', 'source-sans-3-latin-wght-normal'].map((prefix) => {
  const matches = rendered.filter(
    (f) => f.startsWith('_astro/' + prefix + '.') && /^_astro\/[\w-]+\.[\w-]+\.woff2$/.test(f),
  );
  assert.equal(matches.length, 1, 'Unexpected Latin font');
  const family = prefix.startsWith('newsreader') ? 'newsreader' : 'source-sans-3';
  assert.deepEqual(
    bytes(matches[0]),
    readFileSync('node_modules/@fontsource-variable/' + family + '/files/' + prefix + '.woff2'),
  );
  return matches[0];
});
const subsets = fonts.map((source) => {
  const data = readFileSync(fontRoot + '/' + source);
  const path = 'fonts/' + source.replace(/-subset\.woff2$/, '-' + digest(data).slice(0, 12) + '.woff2');
  assert.deepEqual(bytes(path), data);
  return path;
});
const expected = [
  ...pages.map(pageFor),
  ...assets,
  ...cards,
  'robots.txt',
  'sitemap.xml',
  ...subsets,
  ...latin,
].sort();
assert.deepEqual(rendered, expected, 'Unexpected or missing Pages file');
for (const f of assets) assert.deepEqual(bytes(f), readFileSync('public/' + f));
for (const f of ['social/carambi-en.png', 'social/carambi-zh.png', ...cards]) {
  const png = bytes(f);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
}
assert.equal(html('robots.txt'), readFileSync('src/data/robots.txt', 'utf8'));
assert.deepEqual(
  [...html('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((x) => x[1]),
  ['/', '/zh/', catalog, ...published.map((w) => w.path)].map((p) => origin + p),
);
const allowedExternal = new Set([
  'https://space.bilibili.com/348946100/',
  'https://github.com/yangtaomijian',
]);
const guides = JSON.parse(readFileSync('src/data/guides.json'));
for (const g of guides)
  for (const item of [g.zh, g.en])
    if (item) {
      const address = new URL(item.url);
      assert.equal(address.protocol, 'https:');
      assert.match(address.hostname, /^[a-z-]+\.carambi\.com$/);
      allowedExternal.add(item.url);
    }
for (const w of works)
  if (w.relatedVideo) allowedExternal.add(w.relatedVideo.url);
  else if (w.url) {
    allowedExternal.add(w.url);
    for (const b of w.blocks) {
      if (b.level) allowedExternal.add(w.url + '?t=' + b.at);
      for (const clip of clipsOf(b)) allowedExternal.add(w.url + '?t=' + clip.st);
    }
  }
const icon = '/favicon.svg?v=' + digest(bytes('favicon.svg')).slice(0, 12);
const anchors = new Map();
for (const path of pages) {
  const doc = html(pageFor(path));
  const ids = [...doc.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, 'Duplicate id ' + path);
  anchors.set(path, new Set(ids));
}
let links = 0;
for (const path of pages) {
  const doc = html(pageFor(path));
  const w = works.find((item) => item.path === path);
  const missing = path === '/404.html';
  const faces = [...doc.matchAll(/@font-face\s*\{\s*font-family:\s*(Wen|Song);\s*src:\s*url\('\/(.*?)'\)/g)];
  assert.deepEqual(faces.map((m) => [m[1], m[2]]), [['Wen', subsets[0]], ['Song', subsets[1]]], path);
  const preload = `<link rel="preload" href="/${subsets[0]}" as="font" type="font/woff2" crossorigin="anonymous">`;
  assert.equal(doc.split(preload).length - 1, missing ? 0 : 1, 'Wen preload ' + path);
  for (const source of fonts) assert(!doc.includes('/fonts/' + source), 'Unversioned font ' + path);
  const en = path === '/' || missing;
  const externalScripts = [...doc.matchAll(/<script\b[^>]*\ssrc\s*=\s*(?:"([^"]+)"|\x27([^\x27]+)\x27|([^\s>]+))[^>]*>/gi)];
  assert.deepEqual(
    externalScripts.map((m) => m[1] ?? m[2] ?? m[3]),
    missing ? [] : ['https://static.cloudflareinsights.com/beacon.min.js'],
    'Only the main-site analytics beacon may load: ' + path,
  );
  if (!missing) {
    assert.match(
      externalScripts[0][0],
      /\bdata-cf-beacon="\{&quot;token&quot;:&quot;[a-f0-9]{32}&quot;\}"/,
    );
  }

  assert.equal((doc.match(/rel="icon"/g) || []).length, 1);
  assert(doc.includes('rel="icon" type="image/svg+xml" href="' + icon + '"'));
  assert(doc.includes('lang="' + (en ? 'en' : 'zh-CN') + '"'));
  assert.equal((doc.match(/<h1\b/g) || []).length, 1);
  assert(
    !/(?:file:\/\/|\/Users\/|\.obsidian\/|\/private\/tmp\/|localhost:|127\.0\.0\.1:|sourceMappingURL=|\.srt\b|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|<iframe\b|<video\b|<audio\b)/i.test(
      doc,
    ),
    'Unexpected content ' + path,
  );
  assert.equal(doc.includes('name="robots" content="noindex'), missing);
  assert.equal((doc.match(/rel="canonical"/g) || []).length, missing ? 0 : 1);
  if (!missing) {
    assert(doc.includes('rel="canonical" href="' + origin + path + '"'));
    assert(doc.includes('property="og:url" content="' + origin + path + '"'));
    assert(doc.includes('name="twitter:card" content="summary_large_image"'));
    for (const [key, value] of [
      ['width', 1200],
      ['height', 630],
      ['type', 'image/png'],
    ]) {
      assert(doc.includes('property="og:image:' + key + '" content="' + value + '"'));
    }
    const card = w ? origin + '/' + cardPath(w) : origin + '/social/carambi-' + (en ? 'en' : 'zh') + '.png';
    if (w) {
      assert(cardAlt(w).includes(w.title) && cardAlt(w).includes(w.by));
    }
    for (const key of [
      'property="og:image"',
      'name="twitter:image"',
      'property="og:image:alt"',
      'name="twitter:image:alt"',
    ]) {
      assert.equal(doc.split(key).length, 2, 'Missing or duplicate ' + key);
    }
    assert(
      doc.includes('property="og:image" content="' + card + '"') &&
        doc.includes('name="twitter:image" content="' + card + '"'),
    );
  }
  assert.equal((doc.match(/rel="alternate"/g) || []).length, w || missing || path === catalog ? 0 : 3);
  if (w) {
    const data = JSON.parse(doc.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(data.image, origin + '/' + cardPath(w));
    assert.equal(data.headline, w.title);
    assert.equal(data.author.name, w.by);
    assert.equal(data.mainEntityOfPage, origin + path);
    assert.equal(data.datePublished, w.publishedOn);
    assert.equal(data.dateCreated, w.writtenOn);
    assert.equal(data.isBasedOn, videoOf(w)?.url);
    assert(doc.includes('property="article:published_time" content="' + w.publishedOn + '"'));
    assert.equal(doc.includes('property="og:locale:alternate"'), false);
    for (const b of w.blocks) assert(anchors.get(path).has(b.id));
    assert(doc.includes('href="' + catalog + '#item-' + w.slug + '"'));
    const mate = counterpart(w);
    assert.equal(doc.includes('class="mate"'), !!mate);
    if (mate) assert(doc.includes('class="mate" href="' + mate.path + '"'));
    if (w.series) {
      const targets = w.blocks.flatMap((b) => b.level ? [b.at] : clipsOf(b).map((clip) => clip.st));
      const timed = [...doc.matchAll(/href="(https:\/\/www\.bilibili\.com\/video\/[^"]+\?t=\d+)"/g)];
      assert.deepEqual(timed.map((m) => m[1]), targets.map((s) => w.url + '?t=' + s), 'Video links at ' + path);
      const series = episodes.filter((v) => v.series === w.series);
      const index = series.indexOf(w);
      const expected = [];
      for (const step of [-1, 1]) {
        const other = series[index + step];
        if (!other) continue;
        const same = other.num === w.num;
        assert(step * (same ? other.part - w.part : other.num - w.num) > 0, 'Incorrect reading order');
        expected.push([other.path, w.series + '　' + (step < 0 ? '上一' : '下一') + (same ? '篇' : '期')]);
      }
      const links = doc.matchAll(/<a href="([^"]+)" data-reading><span class="hint">([^<]+)<\/span>/g);
      const actual = [...links].filter(([, href]) => href !== mate?.path).map(([, href, hint]) => [href, hint]);
      assert.deepEqual(actual, expected, 'Incorrect transcript navigation at ' + path);
    }
  } else if (path === catalog) {
    const rows = [...doc.matchAll(/id="item-([^"]+)"/g)].map((m) => m[1]);
    const ordered = episodes.map((v) => v.slug);
    assert.deepEqual(rows.filter((slug) => ordered.includes(slug)), ordered, 'Transcript directory order');
    for (const item of works) {
      assert(anchors.get(path).has('item-' + item.slug));
      assert.equal(doc.split('href="' + item.path + '"').length, 2);
    }
    assert.equal((doc.match(/data-published="/g) || []).length, works.length);
    for (const id of ['scripts', 'beyond'])
      assert.equal(
        anchors.get(path).has(id),
        sections.some((s) => s.id === id),
      );
  } else if (!missing) {
    for (const section of sections)
      assert(doc.includes('href="' + catalog + (en ? '?from=en' : '') + '#' + section.id + '"'));
    assert.equal((doc.match(/data-published="/g) || []).length, works.length);
    for (const id of ['guides', 'guides-title', 'about', 'about-title', 'hero-title'])
      assert(anchors.get(path).has(id));
    for (const [language, to] of [
      ['en', '/'],
      ['zh-Hans', '/zh/'],
      ['x-default', '/'],
    ])
      assert(doc.includes('hreflang="' + language + '" href="' + origin + to + '"'));
    const editions = guides.map((g) => (en ? g.en : g.zh)).filter(Boolean);
    assert.equal(editions.length, en ? 4 : 5);
    assert.deepEqual(
      [...doc.matchAll(/<a\b[^>]*?\shref="(https:\/\/[a-z-]+\.carambi\.com\/[^"]*)"/g)].map((m) => m[1]),
      editions.map((g) => g.url),
      'Unexpected guide destinations on ' + path,
    );
    for (const item of works) assert(doc.includes('href="' + item.path + (en ? '?from=en' : '') + '"'));
  }
  const citations = w?.relatedVideo
    ? w.blocks.flatMap((b) => (b.runs || []).filter((r) => r.href).map((r) => r.href))
    : [];
  let cited = 0;
  for (const match of doc.matchAll(/<a\b[^>]*?\shref="([^"]*)"[^>]*>/g)) {
    links++;
    const citation = match[0].includes(' class="citation"');
    const href = citation ? match[1].replaceAll('&amp;', '&') : match[1];
    if (citation) assert.equal(href, citations[cited++], 'Citation differs from the approved text');
    const u = new URL(href, origin + path);
    if (u.origin !== origin) {
      assert(citation || allowedExternal.has(href), 'Unexpected destination ' + href);
      assert(match[0].includes('rel="noopener noreferrer"'));
    } else {
      assert(anchors.has(u.pathname), 'Dangling page ' + href);
      assert(!u.hash || anchors.get(u.pathname).has(u.hash.slice(1)), 'Dangling fragment ' + href);
      assert(!u.search || u.search === '?from=en');
    }
  }
  assert.equal(cited, citations.length, 'Missing citation on ' + path);
}
console.log(
  JSON.stringify({
    mode: 'public',
    files: rendered.length,
    pages: pages.length,
    links,
    readings: works.length,
  }),
);
