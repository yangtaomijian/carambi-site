# Maintaining Carambi

## Stable routes and data

Build at the domain root with trailing slashes. Keep `/` for English and `/zh/` for Chinese. Existing homepage fragments `#hero-title`, `#about`, `#about-title`, `#guides` and `#guides-title` remain addressable. The identity now serves as the About target. The bilingual return links on `/404.html` work from arbitrary missing paths.

Use `src/data/guides.json` as the single ordered list. Each edition has a real name, version and HTTPS URL. Use a null English edition for a Chinese-only guide. Chinese currently has five entries and English has four. Keep Etheria's separate release labels. Check both destinations when coverage changes.

A Chinese work lives at `/zh/read/<slug>/`. Reuse the same URL from either homepage. The optional `?from=en` selects the English return link and is absent from canonical URLs. A transcript returns to `#scripts`. No locale redirect is required. Keep the original chapter and paragraph IDs stable after release.

## Editorial handoff

The Git repository itself is public. Never copy source notebooks, drafts, raw subtitles, screen captures, recordings, third-party artwork, editing directions or audit exports into it. Ignoring a file during rendering cannot protect a file pushed to GitHub.

Prepare one UTF-8 JSON file per reading outside the checkout. Preserve the approved wording and block order. Keep standalone third-party dialogue and production notes separate. Check the publication scope of quotations and translations. Map chapter titles and timestamps to the published original. Check every change of speaker in context. The metadata fields below are separate from the text.

- Both forms have `title`, `by` and `blocks`. Every block has a permanent lowercase `id`, `level` (0, 2 or 3) and single-line `text`. Use level 0 for a natural paragraph. The renderer escapes text. Never paste HTML.
- An essay includes `writtenOn` in YYYY-MM-DD format. A video transcript uses `series`, integer `num`, the original Bilibili `url`, and `originalDate`. Each chapter uses level 2, integer seconds `at` and the matching `stamp` in mm:ss. A paragraph can have a separate `gap` object containing `st`, `stamp` and a factual `label` for a necessary return to the original. It never changes the author's prose.
- Use stable lowercase ASCII slugs with optional hyphens. Store each approved file at `content/<slug>.json`. Record the SHA-256 of the exact file bytes with `shasum -a 256`.
- Keep `content/editions.json` in reading order. Each entry has exactly `slug`, `sha256` and `publishedOn`. Use the actual first publication date on Carambi in YYYY-MM-DD format, local to Shanghai. Keep that date when correcting a file. Preserve the separate writing date or original video date. Never derive the publication date from a build timestamp.
- The manifest governs both homepages, reading routes, links between works, the font selection and the sitemap. Duplicate entries, unlisted works or missing dates stop the build.

## First publication

On 2026-12-13 the site added the essay `beginning`, the FVN episodes `fvn-01` and `fvn-02`, and the first 舵丸创作史 narration `maru-01`. Preserve these paths. A narration may depend on the original video for dialogue. Keep the corresponding timestamp links without adding text to fill those passages.

## Fonts and sharing

Use Node.js 24 and `npm ci`. Ordinary builds use the two selected WOFF2 files and their receipt. FontTools is needed only when the selected character set changes. The input fonts are SHA-256 pinned in `scripts/subset-wenkai.py`. If upstream bytes differ, stop and verify the source and licence. The generator accepts local files using `--source` for LXGW WenKai Regular v1.522 and `--serif` for Noto Serif SC. Without them it reads the cache or retrieves whole source fonts. No text is sent to the font host.

```sh
python3 -m venv /tmp/carambi-fonts
/tmp/carambi-fonts/bin/pip install -r scripts/font-requirements.txt
/tmp/carambi-fonts/bin/python scripts/subset-wenkai.py
npx --no-install playwright install --only-shell chromium webkit
npm run cards
```

The script builds WenKai for UI, guide and reading copy and Noto Serif SC for titles. It verifies the resulting character maps. Regenerate and review `content/fonts/` when public text changes. The wordmark uses a dedicated italic Newsreader subset. Upright Newsreader and Source Sans 3 come from locked packages. Keep all four notices under `public/fonts/`. The two 1200 × 630 social cards use only the wordmark, print, signature and locale URL. Regenerate them when those change and inspect the engraving.

## Approval and release

1. Record author approval and the publication date for each selected work outside the repository. Copy only the approved reading files and update the public manifest with their verified digests and dates. Rebuild the public subsets from that selection. Keep work files and unapproved character sets outside the repository.
2. If a production source file is intentionally added or removed, review the explicit path list in `scripts/files.json`. Publication files are derived from the manifest. The release checks fail on unlisted files, stale font inputs, changed digests, symlinks, invalid chapter times, broken fragments, missing assets or unexpected output. Keep the separate userscript byte-identical unless it has its own review.
3. Use a clean checkout without local tool output or Finder metadata. Run `npm ci`, `npm run build`, `npm test` and `npm run test:browser` with both browser engines installed. Verify the public file list and inspect the exact diff and new binary resources. Check no hidden work remains in source, webfonts, social images, HTML, metadata or URLs. Filesystem checks support human review and cannot grant editorial permission.
4. Validate both homepage languages, responsive layout, deep links, history, disabled JavaScript, failed fonts, touch targets, themes and zoom. Test external media destinations manually. Homepage language alternates and x-default apply only to real bilingual pages. A published reading gets a canonical URL, Article metadata and a sitemap entry. Preserve the crawler policy in `src/data/robots.txt`.
5. Obtain separate release approval before pushing. The main-branch Pages workflow checks out with read access, builds once, tests that output and uploads only `dist/`. The deploy job alone has Pages write authority. The custom domain remains in Pages settings. No CNAME, subsite changes or service credentials are needed.
6. After an authorized publication, verify the exact commit, both Actions jobs, the custom domain, both homepages, selected readings and anchors, missing-path 404, robots, sitemap, social cards and fonts. Check omitted paths no longer serve a page. Record the new baseline only after these checks. For a rollback review a revert of the release diff, verify the restored manifest and assets, and obtain separate approval.
