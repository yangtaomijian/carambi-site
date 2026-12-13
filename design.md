# Carambi design guide

Version 1.0 · 2026-12-13 · Production

## Identity

Carambi is a personal website. Use the italic Carambi wordmark with the signature 杨桃 in both languages. Keep the complete, single-colour carambola engraving with its stem, leaves, whole fruit and cross section. The signature identifies the author in text. The engraving is decorative and hidden from screen readers.

Use warm paper #fbf9f3, ink #25231f and brick red #a13822. Dark paper is #201e1c with ink #e9e4da and accent #f59579. Preserve the negative space inside the engraving by supplying its paper colour. Use the accent for the wordmark, print, essay titles, chapter headings and links. Rules separate neighbouring rows. Retain generous blank space around the signature.

## Homepage · 印记

On wide screens the wordmark, author links, print and writing form the left column. The guide list sits on the right. The layout stops growing at 1140 CSS pixels. At 820 pixels and below, keep the print beside the identity, then place writing and guides in a single reading order. Large text may reflow onto additional lines. Keep the complete print visible and controls independent.

- An essay links directly by its original title under the signature. Keep dates on the reading page.
- A native disclosure contains video transcripts. Each transcript follows the original narration and can refer readers back to the video for context. Show the available series names and exact count when closed. In the open list show series, episode and full original title. Derive these from the same selected works as the reading pages. Keep guide positions stable on desktop. On narrow screens opening the list pushes the guides down. Preserve history and the open list on return.
- Omit empty sections. A single item needs no archive. Use no sample works, placeholder links, marketing summaries, embedded players, filters or empty series pages.
- The guide name and version open that language of the guide. A separate language link includes its own version when different. Give each link its own keyboard focus and hit area. Preserve the order maintained in the guide data.
- The English homepage discloses the language before Chinese writing. Keep the author and work titles in Chinese. Language switching changes the homepage. A reading page has one canonical address for the language actually available.

## Reading · 初读

Use a quiet, single column. The maximum measure is 48 em. Body text ranges from 18 to 20 CSS pixels at default settings and uses a 1.7 line height. The 1440-pixel reference has a 960-pixel measure. At narrower widths let the column use the available space. Keep the paragraph spacing, heading levels, emphasis and punctuation of the approved text. Never add a pull quote, caption, illustration or translation for balance.

Use Newsreader italic for the wordmark, upright Newsreader for English guide titles, Noto Serif SC for Chinese titles on the homepage, Source Sans 3 and system sans for controls, and LXGW WenKai with Georgia and local text figures for reading. Keep real Latin names, closing punctuation and paired Chinese marks legible at narrow widths. Preserve user zoom and ensure a readable fallback if fonts fail.

Place an essay's writing date by the author. Only a separate, confirmed web publication date belongs in publication metadata. A transcript names the series, episode, author, original video publication date and source link. A concise scope note may identify excluded dialogue. Do not silently complete a spoken sentence with a line from another speaker.

The contents menu targets the current page. Chapter timestamps and contextual links open the original video. Adjacent published episodes and the relevant author-written section may appear at the end, only when both ends exist. Let the last paragraph stand on its own. A short chapter can be intentional.

## Interaction and continuity

Use semantic links, headings and native details. Keep the page usable without script. Enable the reading theme switch only when available. Honour the system until the reader explicitly chooses a theme. Do not record reading history or search behaviour.

Labels and the switch to the other language must remain distinguishable from links that leave Carambi. Keep focus visible, provide a skip link and allow Escape to close the reading menu. Test the real title lengths, deep links and return paths in both languages, both themes and with increased type. The website remains static and has no site-wide navigation drawer.
