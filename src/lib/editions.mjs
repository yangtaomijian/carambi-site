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
  const pad = (i) => String(i).padStart(2, '0');
  const minutes = Math.floor(n / 60);
  const clock = pad(minutes) + ':' + pad(n % 60);
  const longClock = Math.floor(minutes / 60) + ':' + pad(minutes % 60) + ':' + pad(n % 60);
  assert(
    Number.isSafeInteger(n) &&
      n >= 0 &&
      (t === clock || (n >= 3600 && t === longClock)),
    'Mismatched chapter timestamp',
  );
}
// Research citations are text and reviewed HTTPS destinations, never embedded markup.
const sources = new Set([
  'archive.org', 'carambi.com', 'docs.google.com', 'echoproject.itch.io',
  'faculty.washington.edu', 'fruitz.blog105.fc2.com', 'jerichowo.itch.io', 'new.ciao.jp',
  'note.com', 't.me', 'web.archive.org', 'www.mhlw.go.jp', 'www.morenatsugame.com',
  'www.neogaf.com', 'www.patreon.com', 'www.pixiv.net', 'www.untendo.com', 'www.youtube.com',
]);
function runText(run) {
  if (typeof run === 'string') {
    assert(run && !/[\u0000-\u001f]/u.test(run));
    return run;
  }
  if ('code' in run) {
    strictKeys(run, 'code');
    text(run.code);
    return run.code;
  }
  strictKeys(run, 'label href');
  text(run.label);
  text(run.href);
  const u = new URL(run.href);
  assert(u.protocol === 'https:' && sources.has(u.hostname) && !u.port && !u.username && !u.password);
  assert.equal(u.href, run.href, 'Use a canonical citation URL');
  return run.label;
}
function researchText(b) {
  if ('table' in b) {
    strictKeys(b, 'id level table');
    assert(Array.isArray(b.table) && b.table.length >= 2);
    for (const row of b.table) {
      assert(Array.isArray(row) && row.length === b.table[0].length && row.length >= 2);
      row.forEach(text);
    }
    return b.table.flat().join('');
  }
  if ('quote' in b) {
    strictKeys(b, 'id level quote');
    assert(Array.isArray(b.quote) && b.quote.length);
    b.quote.forEach(text);
    return b.quote.join('');
  }
  const note = 'note' in b ? ' note' : '';
  if ('runs' in b) {
    strictKeys(b, 'id level runs' + note);
    assert(Array.isArray(b.runs) && b.runs.length);
    return b.runs.map(runText).join('');
  }
  strictKeys(b, 'id level text' + note);
  return b.text;
}
export function clipsOf(block) {
  if (!('gap' in block)) return [];
  return Array.isArray(block.gap) ? block.gap : [block.gap];
}
export function validate(work) {
  const film = 'series' in work;
  const research = 'relatedVideo' in work;
  const fields = film
    ? 'num url series originalDate' + ('part' in work ? ' part' : '') + ('notice' in work ? ' notice' : '')
    : research
      ? 'writtenOn relatedVideo abstract keywords' + ('notice' in work ? ' notice' : '')
      : 'writtenOn';
  strictKeys(work, 'title by blocks ' + fields);
  text(work.title);
  text(work.by);
  if (film && 'part' in work) assert(Number.isSafeInteger(work.part) && work.part > 0, 'Invalid part');
  if (film) date(work.originalDate);
  else date(work.writtenOn);
  if ('notice' in work) text(work.notice);
  if (research) {
    strictKeys(work.relatedVideo, 'series num url');
    text(work.abstract);
    text(work.keywords);
  }
  if (film || research) {
    const video = research ? work.relatedVideo : work;
    text(video.series);
    assert(
      typeof video.url === 'string' &&
        /^https:\/\/www\.bilibili\.com\/video\/BV[A-Za-z0-9]{10}\/$/.test(video.url),
    );
    assert(Number.isSafeInteger(video.num) && video.num > 0);
  }
  assert(Array.isArray(work.blocks) && work.blocks.some((b) => b.level === 0));
  const ids = new Set(['top', 'heading', 'text']);
  const notes = new Set();
  let last = -1,
    heading = false;
  for (const [index, b] of work.blocks.entries()) {
    const chapter = film && b.level !== 0;
    if (research && b.level === 0) {
      text(researchText(b));
      if ('note' in b) {
        const target = work.blocks.find((block) => block.id === b.note);
        assert(target?.level === 0 && target !== b && !('note' in target) && !notes.has(b.note));
        assert('text' in target || 'runs' in target);
        notes.add(b.note);
      }
    } else {
      const options = film && !chapter
        ? ('gap' in b ? ' gap' : '') + ('spoiler' in b ? ' spoiler' : '')
        : '';
      strictKeys(b, 'text id level' + (chapter ? ' at stamp' : '') + options);
      text(b.text);
      if ('spoiler' in b) {
        text(b.spoiler);
        if ('gap' in b) assert(work.blocks[index + 1]?.spoiler !== b.spoiler, 'Put links after the fold');
      }
    }
    assert([0, 2, 3].includes(b.level) && (!chapter || b.level === 2));
    assert(b.level !== 3 || heading, 'Orphaned subheading');
    if (b.level === 2) heading = true;
    assert(/^[a-z][a-z0-9-]*$/.test(b.id) && !ids.has(b.id), 'Duplicate or invalid block id');
    ids.add(b.id);
    if (chapter) {
      time(b.stamp, b.at);
      assert(b.at > last);
      last = b.at;
    }
    if ('gap' in b) {
      const clips = clipsOf(b);
      assert(film && !chapter && clips.length);
      for (const clip of clips) {
        strictKeys(clip, 'st stamp label' + (clip?.quote ? ' credit quote' : ''));
        text(clip.label);
        if (clip.quote) {
          text(clip.credit);
          assert(!b.spoiler && Array.isArray(clip.quote) && clip.quote.length);
          clip.quote.forEach(text);
        }
        time(clip.stamp, clip.st);
        assert(clip.st > last);
        last = clip.st;
      }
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
    // Keep a plain-text equivalent for the browser's block-by-block comparison.
    if (w.relatedVideo)
      for (const b of w.blocks) if (!('text' in b)) b.text = researchText(b);
    assert(publishedOn >= (w.writtenOn || w.originalDate), 'Publication precedes original');
    return { ...w, slug, path: '/zh/read/' + slug + '/', publishedOn };
  });
  for (const file of readdirSync(root)) assert(allowed.has(file), 'Unlisted file in content directory');
  return works;
}
export const published = readEditions(content);
export const works = published;
assert(new Set(works.map((w) => w.slug)).size === works.length, 'Duplicate publication');
export const essays = works.filter((w) => !w.series && !w.relatedVideo);
export const videoOf = (w) => w.relatedVideo ?? (w.series ? w : null);
function bySeries(items) {
  const groups = new Map();
  for (const w of items) {
    const { series, num } = videoOf(w);
    if (!groups.has(series)) groups.set(series, []);
    const row = groups.get(series);
    for (const other of row) {
      if (videoOf(other).num !== num) continue;
      assert(w.part && other.part && w.part !== other.part, 'Duplicate episode in one section');
      assert(other.url !== w.url, 'Reused video in split episode');
    }
    row.push(w);
  }
  return Array.from(groups, ([name, entries]) => ({
    name,
    entries: entries.sort((a, b) => videoOf(a).num - videoOf(b).num || (a.part ?? 0) - (b.part ?? 0)),
  }));
}
export const seriesEssays = bySeries(works.filter((w) => w.relatedVideo));
export const transcripts = bySeries(works.filter((w) => w.series));
export const episodes = transcripts.flatMap((g) => g.entries);
// Group only named parts of a single episode in an already sorted series.
// Never infer future parts or invent labels for differently titled editions.
export function partTitle(w) {
  const match = w.part && /^(.+?)（([^（）]+)）：(.+)$/u.exec(w.title);
  return match ? { episode: match[1], label: match[2], subtitle: match[3] } : null;
}
export function directoryRows(entries) {
  const rows = [];
  for (const work of entries) {
    const num = videoOf(work).num;
    if (rows.at(-1)?.num !== num) rows.push({ num, entries: [] });
    rows.at(-1).entries.push(work);
  }
  return rows.map(({ num, entries }) => {
    const names = entries.map(partTitle);
    const grouped = names.every((m) => m && m.episode === names[0].episode)
      && new Set(names.map((m) => m.label)).size === entries.length;
    return {
      num,
      title: grouped ? names[0].episode : null,
      parts: entries.map((w, i) => ({
        work: w,
        label: grouped ? names[i].label : String(num).padStart(2, '0'),
        title: grouped ? names[i].subtitle : w.title,
      })),
    };
  });
}
export const sections = [
  { id: 'beyond', label: '视频之外', en: 'Essays', groups: seriesEssays },
  { id: 'scripts', label: '视频文字稿', en: 'Video transcripts', groups: transcripts },
]
  .filter((x) => x.groups.length)
  .map((x) => ({ ...x, count: x.groups.reduce((total, g) => total + g.entries.length, 0) }));
export function counterpart(w) {
  const video = videoOf(w);
  if (!video) return;
  return works.find((other) => {
    const match = videoOf(other);
    return (
      match &&
      Boolean(w.series) !== Boolean(other.series) &&
      match.series === video.series &&
      match.num === video.num &&
      match.url === video.url
    );
  });
}
export const catalog = '/zh/read/';
export const issue = (n) => '第' + (n < 10 ? '〇一二三四五六七八九'[n] : n) + '期';
export const fonts = ['LXGWWenKai-Regular-subset.woff2', 'NotoSerifSC-subset.woff2'];
export const fontRoot = join(content, 'fonts');

// Read lazily so the subset generator can import this module before writing the fonts.
export function webFonts() {
  return fonts.map((source) => {
    const hash = digest(readFileSync(join(fontRoot, source))).slice(0, 12);
    const file = source.replace('-subset.woff2', `-${hash}.woff2`);
    return { source, file, href: '/fonts/' + file };
  });
}
