# Maintaining Carambi

Carambi is a static Astro site deployed at the root of `https://carambi.com/`. The game guides run on separate subdomains.

## Routes and components

- `src/pages/index.astro` and `src/pages/zh/index.astro` render the shared `Home.astro` component at `/` and `/zh/`. Keep the homepage anchors `#hero-title`, `#about`, `#about-title`, `#guides` and `#guides-title` stable. `#recent` opens recent additions. Existing `#scripts` links lead to the transcript section of the directory.
- `src/pages/zh/read/index.astro` generates `/zh/read/`. `#scripts`, `#beyond` and `#articles` open the corresponding nonempty forms. Each text links back to `#item-<slug>`. Browser Back restores the previous list from its history entry. The last selection in the current tab also supports the return link in the text. The selected row is briefly highlighted.
- The directory derives counts and search terms from the same published works that supply the links. It matches titles, series, form, episode numbers and part labels locally. Spaces combine terms. Search covers all forms and clearing it restores the active filter. Never add a separate list of planned entries. Regenerate both font subsets when the directory labels change.
- `src/pages/zh/read/[slug].astro` generates one page per text at `/zh/read/<slug>/`. Both homepages link to the same text. The optional `?from=en` selects the return language. It stays out of canonical URLs.
- `SiteHead.astro` provides metadata and restores the saved theme before the page renders. `ThemeToggle.astro` supplies the button and icon. The `carambi-tone` storage key holds `light` or `dark`. With no saved value the page follows the system. Clearing the key and reloading restores that behaviour.
- `src/styles/home.css` shares the grid measurements with the dark desktop background. At 820 CSS pixels and below the guide section carries its own background. Check both sides of that breakpoint with recent additions expanded. Keep the dark theme colour in `SiteHead.astro` in sync with the top of each page.
- `public/favicon.svg` responds to the browser’s preferred colour scheme. Each page links to `/favicon.svg` with a version derived from the SVG bytes. After a change, check the new version in the built HTML and the icon on light and dark tab bars. A pinned tab may keep its own cached copy.
- `src/pages/404.astro` has links to both homepages. The crawler policy lives in `src/data/robots.txt`. The generated sitemap includes both homepages, the directory and all published texts.

## Update a guide

Edit the matching entry in `src/data/guides.json`. Its position sets the display order. Each `zh` or `en` edition supplies its own `name`, `version` and HTTPS `url`. A null edition omits the row in that language. The Chinese homepage has five guides and the English homepage has four.

For example, Etheria’s Chinese link goes to `https://etheria.carambi.com/` and shows 全汉化版. Its English link goes to `https://etheria.carambi.com/en/` and shows Official FINAL. Update the affected edition when coverage changes. The guide sites manage their own language links.

## Add or update a text

Store each text in `content/<slug>.json` as UTF-8. Slugs use lowercase ASCII letters, digits and single hyphens. Preserve the slug and existing block IDs when editing so incoming links keep working.

| Field | Use |
| --- | --- |
| `title`, `by`, `blocks` | Title, author and ordered text blocks |
| `id`, `level`, `text` | Stable block ID, heading level and single-line plain text. Use 0 for a paragraph, 2 for a heading and 3 for an essay subheading |
| `writtenOn` | Essay writing date |
| `relatedVideo` | For a series essay, an object with `series`, `num` and `url` matching the original video |
| `abstract`, `keywords`, `notice` | Series essay summary and keywords as strings, with an optional note |
| `series`, `num`, `url`, `originalDate` | Video series, positive episode number, Bilibili URL and original video date |
| `part` | Optional positive integer for a transcript in a multi-part episode. Give each part its own title, slug, video URL and dates |
| `at`, `stamp` | Video chapter start in integer seconds and the corresponding mm:ss. Use h:mm:ss from one hour onward. Start the first chapter at zero and increase times in order |
| `gap` | Optional video paragraph link with `st` in seconds, `stamp` and `label`. Use an ordered array for multiple links after one paragraph. Keep links and chapter times strictly increasing throughout the video |
| `gap.quote`, `gap.credit` | Optional quoted lines and their source, both required together. The quotation is separate from the narration |
| `notice` | Optional opening note on a video transcript or research article |
| `spoiler` | Give consecutive video paragraphs the same short subject to fold them together. Preserve each paragraph ID. Only the last can have a link, shown outside the fold to resume playback. Do not attach a quote to a folded paragraph |

For a multi-part episode, keep the same `series` and `num` across all its transcripts. Give each a distinct `part` in reading order and include the part name in the title. Do not mix split and unsplit transcripts for one episode. Add only the parts ready to publish. The directory and footer follow episode and part order, while recent additions follow `publishedOn`. A series essay can still link to the matching video independently.

Research articles may replace a level 0 block's `text` with one of these fields. Use `runs` for an ordered array of strings, `{ "label": "...", "href": "https://..." }` citations and `{ "code": "..." }` identifiers. Use `table` for rows of cells with a header row, or `quote` for a list of quoted paragraphs. An optional `note` on a text or runs paragraph points to a separate footnote paragraph by ID. Each footnote has one reference. Keep plain text free of Markdown and HTML.

Check citation destinations before publishing. Each link must use a reviewed HTTPS host in `src/lib/editions.mjs`. The static check compares every rendered citation to the article's own links in reading order.

Add the slug, SHA-256 digest of the JSON file and web publication date to `content/editions.json` as `slug`, `sha256` and `publishedOn`. Use YYYY-MM-DD dates. The publication date is the first day the text appeared on Carambi in Shanghai time. It stays the same after corrections. Recompute the digest after editing a text.

```sh
shasum -a 256 content/beginning.json
```

The manifest drives the homepages, reading routes, related links, sharing images and sitemap. The directory groups texts by form and then by series in order of first appearance in the manifest. Episode numbers set the reading order within each group. A series essay and a transcript have independent entries and dates. The site links them when the series, episode and video URL all match.

`Freshness.astro` counts 14 calendar days from `publishedOn`, including the publication day, using Shanghai time. Editing a text or changing its original video date does not restart the window. The browser recalculates badges at midnight and when a page is restored. No rebuild is needed for expiry. When testing, check the day before and after expiry, overlapping dates and the empty state. The manifest lists public texts only. A future date cannot hide a file from the static site.

## Directory and reading navigation

The directory groups numbered parts with titles of the form `总标题（篇名）：副标题` under one episode heading. The first available part starts the group. Keep the same total title and a different part label for each entry. Inconsistent naming falls back to separate full titles. The count, badges, return anchors and publication dates belong to each text. Video links use total seconds, including times over one hour.

The in-page reader reuses the native chapter menu. Test narrow and wide windows, direct heading links, chapters spanning an hour, scroll tracking, Escape, jumps to both ends and return to the previous position. Keep the native menu and footer usable without scripts.

## Fonts and sharing

The build uses the WOFF2 subsets in `content/fonts/`. When interface or reading text changes the set of characters, regenerate the subsets and `receipt.json` from the project root with Node.js and Python installed.

```sh
python3 -m venv /tmp/carambi-fonts
/tmp/carambi-fonts/bin/pip install -r scripts/font-requirements.txt
/tmp/carambi-fonts/bin/python scripts/subset-wenkai.py
```

Keep the source filenames stable. The build adds the first 12 characters of each subset's SHA-256 to its public filename. Only a changed font gets a new URL. The static checks verify the served bytes, both font faces and the WenKai preload against the source files.

The generator checks source hashes and character coverage. It uses cached or downloaded fonts unless given local files through `--source` for LXGW WenKai Regular v1.522 and `--serif` for Noto Serif SC. The italic wordmark has its own subset. Newsreader and Source Sans 3 ship with the locked npm packages. Font licences are in `public/fonts/`.

Run `npm run cards` with Chromium installed to regenerate the two homepage images in `public/social/` after changing the wordmark, engraving, signature or site URLs. Adding a text leaves those images alone.

The Astro build runs `scripts/social/work.mjs` after rendering the pages. Chromium loads local fonts and the engraving offline. The renderer fits the original title in up to three lines and stops if it cannot fit the full title or credit. Check the indicated text, font coverage and `scripts/social/work.css` if that happens.

Each text gets a PNG in `dist/social/works/`. The slug and a digest of the title, author, caption and template version form the filename. Increase `templateVersion` in `src/lib/share.mjs` when the visual template, engraving or type changes. The Open Graph, Twitter and Article image URLs must all resolve to the same file. Check the built PNG and its alternative text with `npm run preview`. External services can cache earlier previews.

## Build and test

Use Node.js 24 and a clean checkout. For the development server run `npm run dev` after installing dependencies.

```sh
npm ci
npx --no-install playwright install --only-shell chromium webkit
npm run build
npm test
npm run test:browser
npm run preview
```

The build checks source paths, fonts, metadata, internal links and generated files. `npm test` repeats the static checks against `dist/`. Browser tests cover responsive layout, language-specific guide destinations, theme persistence, keyboard controls, chapters, recent additions, directory navigation and browser history.

`scripts/files.json` lists site source files. Update it when adding or removing a component or another source file. Text filenames come from the publication manifest. Static assets are listed in `scripts/boundary.mjs`. Stray files in the source tree, including Finder metadata, can cause a build failure.

The Arena Heat translation script is served directly at [its existing URL](https://carambi.com/userscripts/arena-heat-zh.user.js). The build verifies its digest and checks that the published bytes match the file in `public/userscripts/`.

The [Pages workflow](../.github/workflows/deploy.yml) builds on pushes to `main` and supports manual runs. It tests the generated site and uploads only `dist/`. Deployment runs from `main`. The custom domain is configured in GitHub Pages.
