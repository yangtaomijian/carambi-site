import { lstatSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { requestHash } from './glyphs.mjs';
import { digest, fonts, fontRoot, published } from '../src/lib/editions.mjs';
export const assets = [
  'favicon.svg',
  'fonts/carambi.woff2',
  'fonts/LXGWWenKai-OFL.txt',
  'fonts/noto-OFL.txt',
  'fonts/news-LICENSE.txt',
  'fonts/sans-LICENSE.txt',
  'social/carambi-en.png',
  'social/carambi-zh.png',
  'userscripts/arena-heat-zh.user.js',
];
export function files(dir, skip = new Set()) {
  const out = [];
  function walk(base) {
    for (const name of readdirSync(join(dir, base))) {
      const key = base + name;
      const st = lstatSync(join(dir, key));
      assert(!st.isSymbolicLink(), 'No links in release tree: ' + key);
      if (skip.has(key)) continue;
      if (st.isDirectory()) walk(key + '/');
      else {
        assert(st.isFile(), 'Unexpected filesystem entry');
        out.push(key);
      }
    }
  }
  walk('');
  return out.sort();
}
export function checkFonts() {
  assert(lstatSync(fontRoot).isDirectory());
  assert.deepEqual(files(fontRoot), [...fonts, 'receipt.json'].sort());
  const receipt = JSON.parse(readFileSync(join(fontRoot, 'receipt.json')));
  assert.equal(receipt.requestHash, requestHash, 'Stale font inputs. Regenerate subsets.');
  for (const font of fonts) {
    const raw = readFileSync(join(fontRoot, font));
    assert.equal(raw.subarray(0, 4).toString(), 'wOF2');
    assert.equal(digest(raw), receipt.files[font], 'Wrong font ' + font);
  }
}
export function checkSource() {
  checkFonts();
  assert.deepEqual(files('public'), [...assets].sort(), 'Unexpected public resource');
  assert.equal(
    digest(readFileSync('public/' + assets.at(-1))),
    '7af7f9479e838213eb1a7d1c43c371c0aa0c3b8ebed93e93bec7b7449c68105c',
    'Independent userscript changed',
  );
  assert.equal(
    digest(readFileSync('src/data/robots.txt')),
    'd18370716cadcfe488cb5e2de50512f77934c4260ce40f4a5a99b61bcfc845d5',
    'Crawler policy changed',
  );
  const manifest = JSON.parse(readFileSync('scripts/files.json'));
  const expected = [...manifest, ...published.map((w) => 'content/' + w.slug + '.json')].sort();
  const skip = new Set(['node_modules', '.git', '.astro', 'dist', '.cache']);
  assert.deepEqual(files('.', skip), expected, 'Source file boundary changed');
  if (existsSync('.git')) {
    const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    for (const file of tracked)
      assert(
        expected.includes(file) || (!process.env.CI && !existsSync(file)),
        'Unexpected tracked path ' + file,
      );
  }
}
