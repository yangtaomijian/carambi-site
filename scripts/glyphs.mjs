import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { works, digest, fonts, sections } from '../src/lib/editions.mjs';
import { pathToFileURL } from 'node:url';

// Include UI copy in both languages and the actual selected text, never the parent vault.
function unique(text) {
  return [...new Set([...text].filter((c) => c.codePointAt(0) > 127 && !'→←↑·↗'.includes(c)))]
    .sort()
    .join('');
}
let ui = '一二三四五六七八九十〇第期';
for (const file of readdirSync('src', { recursive: true }).sort()) {
  if (file.endsWith('.astro') || file === 'data/guides.json') ui += readFileSync(join('src', file), 'utf8');
}
export const glyphs = {
  [fonts[0]]: unique(ui + JSON.stringify(works)),
  [fonts[1]]: unique(
    '杨桃文章全部作品搜索结果视频之外视频文字稿' +
      sections.flatMap((s) => s.groups.map((g) => g.name)).join('') +
      works.map((w) => w.title).join(''),
  ),
};
export const requestHash = digest(JSON.stringify(glyphs));
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(JSON.stringify({ requestHash, glyphs }));
}
