import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const inputs = [
  ['Mark', 'public/fonts/carambi.woff2', 'italic', '200 800'],
  ['Wen', 'content/fonts/LXGWWenKai-Regular-subset.woff2', 'normal', '400'],
  [
    'Sans',
    'node_modules/@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2',
    'normal',
    '200 900',
  ],
];
const fonts = inputs
  .map(
    ([name, file, style, weight]) =>
      '@font-face{font-family:' +
      name +
      ';src:url(data:font/woff2;base64,' +
      readFileSync(file).toString('base64') +
      ');font-style:' +
      style +
      ';font-weight:' +
      weight +
      '}',
  )
  .join('\n');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, offline: true });
  const style = readFileSync('scripts/social/card.css', 'utf8');
  const fruit = readFileSync('src/fruit.svg', 'utf8');
  for (const lang of ['en', 'zh']) {
    const url = lang === 'en' ? 'carambi.com' : 'carambi.com/zh/';
    await page.setContent(
      '<!DOCTYPE html><html lang="' +
        lang +
        '"><meta charset=utf-8><style>' +
        fonts +
        style +
        '</style><body><main><h1>Carambi</h1><p lang="zh-CN">杨桃<span>' +
        url +
        '</span></p></main>' +
        fruit +
        '</body></html>',
    );
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () =>
          [...document.fonts].every((f) => f.status === 'loaded') &&
          document.documentElement.scrollWidth === 1200 &&
          document.documentElement.scrollHeight === 630 &&
          document.querySelector('h1').scrollWidth <= document.querySelector('main').clientWidth,
      ),
    );
    assert(
      await page.evaluate(
        () =>
          [...document.querySelectorAll('svg [fill]')].filter(
            (p) => getComputedStyle(p).fill === 'rgb(251, 249, 243)',
          ).length >= 20,
      ),
      'Missing engraving cutouts',
    );
    await page.screenshot({ path: 'public/social/carambi-' + lang + '.png' });
  }
} finally {
  await browser.close();
}
