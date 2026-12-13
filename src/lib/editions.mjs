// Build-time data only. The public directory is closed over its explicit manifest.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

export const digest = (data) => createHash('sha256').update(data).digest('hex');
const content = resolve('content');
assert(!('CARAMBI_REVIEW_DIR' in process.env), 'External content is forbidden');
function strictKeys(o, keys) {
  assert(o && typeof o === 'object' && !Array.isArray(o));
  assert.deepEqual(Object.keys(o).sort(), keys.split(' ').sort(), 'Unexpected edition fields');
}
function text(s) {
  assert(typeof s === 'string' && s.trim() && !/[\u0000-\u001f]/u.test(s), 'Expected single-line text');
}
function date(s) {
  assert(
    typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && new Date(s).toISOString().slice(0, 10) === s,
    'Invalid date',
  );
}
function time(t, n) {
  assert(
    Number.isSafeInteger(n) &&
      n >= 0 &&
      t === [Math.floor(n / 60), n % 60].map((i) => String(i).padStart(2, '0')).join(':'),
    'Mismatched chapter timestamp',
  );
}
export function validate(work) {
  const film = 'series' in work;
  strictKeys(work, 'title by blocks ' + (film ? 'num url series originalDate' : 'writtenOn'));
  text(work.title);
  text(work.by);
  if (film) {
    text(work.series);
    date(work.originalDate);
    assert(
      typeof work.url === 'string' &&
        /^https:\/\/www\.bilibili\.com\/video\/BV[A-Za-z0-9]{10}\/$/.test(work.url),
    );
    assert(Number.isSafeInteger(work.num) && work.num > 0);
  } else date(work.writtenOn);
  assert(Array.isArray(work.blocks) && work.blocks.some((b) => b.level === 0));
  const ids = new Set(['top', 'heading', 'text']);
  let last = -1,
    heading = false;
  for (const b of work.blocks) {
    const chapter = film && b.level !== 0;
    strictKeys(b, 'text id level' + (chapter ? ' at stamp' : '') + (b.gap ? ' gap' : ''));
    assert([0, 2, 3].includes(b.level) && (!chapter || b.level === 2));
    assert(b.level !== 3 || heading, 'Orphaned subheading');
    if (b.level === 2) heading = true;
    assert(/^[a-z][a-z0-9-]*$/.test(b.id) && !ids.has(b.id), 'Duplicate or invalid block id');
    ids.add(b.id);
    text(b.text);
    if (chapter) {
      time(b.stamp, b.at);
      assert(b.at > last);
      last = b.at;
    }
    if (b.gap) {
      assert(film && !chapter);
      strictKeys(b.gap, 'st stamp label');
      text(b.gap.label);
      time(b.gap.stamp, b.gap.st);
      assert(b.gap.st > last);
      last = b.gap.st;
    }
  }
  assert(heading && (!film || work.blocks[0].at === 0));
}
function readEditions(root) {
  assert.equal(realpathSync(root), resolve(root), 'Use a real directory without symlinks');
  const bytes = (file) => {
    const p = join(root, file);
    assert(lstatSync(p).isFile(), 'Non-regular content file');
    return readFileSync(p);
  };
  const manifest = JSON.parse(bytes('editions.json'));
  assert(Array.isArray(manifest));
  const allowed = new Set(['editions.json', 'fonts']);
  const works = manifest.map((row) => {
    strictKeys(row, 'slug sha256 publishedOn');
    const { slug, sha256, publishedOn } = row;
    assert(typeof slug === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug));
    date(publishedOn);
    const name = slug + '.json';
    assert(!allowed.has(name), 'Duplicate slug');
    const raw = bytes(name);
    assert(digest(raw) === sha256, 'Content hash mismatch at ' + slug);
    allowed.add(name);
    const w = JSON.parse(raw);
    validate(w);
    assert(publishedOn >= (w.writtenOn || w.originalDate), 'Publication precedes original');
    return { ...w, slug, path: '/zh/read/' + slug + '/', publishedOn };
  });
  for (const file of readdirSync(root)) assert(allowed.has(file), 'Unlisted file in content directory');
  return works;
}
export const published = readEditions(content);
export const works = published;
assert(new Set(works.map((w) => w.slug)).size === works.length, 'Duplicate publication');
export const essays = works.filter((w) => !w.series);
export const series = [...new Set(works.map((w) => w.series).filter(Boolean))];
export const episodes = series.flatMap((s) => {
  const row = works.filter((w) => w.series === s).sort((a, b) => a.num - b.num);
  assert(new Set(row.map((w) => w.num)).size === row.length, 'Duplicate episode');
  return row;
});
export const issue = (n) => '第' + (n < 10 ? '〇一二三四五六七八九'[n] : n) + '期';
export const fonts = ['LXGWWenKai-Regular-subset.woff2', 'NotoSerifSC-subset.woff2'];
export const fontRoot = join(content, 'fonts');
