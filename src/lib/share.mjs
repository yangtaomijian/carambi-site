import { digest, issue } from './editions.mjs';

const templateVersion = 1;

export function caption(work) {
  if (work.relatedVideo)
    return ['视频之外', work.relatedVideo.series, issue(work.relatedVideo.num)].join(' · ');
  return work.series ? [work.series, issue(work.num), '视频文字稿'].join(' · ') : '文章';
}
export function cardAlt(work) {
  return [work.title, work.by, caption(work), 'Carambi'].join(' · ');
}
export function cardPath(work) {
  // A change in the displayed text creates a fresh URL for link previews.
  const id = digest(JSON.stringify([templateVersion, work.title, work.by, caption(work)])).slice(0, 12);
  return 'social/works/' + work.slug + '-' + id + '.png';
}
