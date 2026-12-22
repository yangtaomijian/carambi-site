# Carambi design guide

## Identity

The italic Carambi wordmark and the signature 杨桃 appear together in both languages. The single-colour carambola engraving shows the stem, leaves, fruit and cross section. Its cutouts take the paper colour. The signature is text, so the decorative engraving can stay hidden from screen readers.

| Colour | Light | Dark |
| --- | --- | --- |
| Homepage · identity and writing | `#fbf9f3` | `#262320` |
| Homepage · guides | `#fbf9f3` | `#191816` |
| Reading pages | `#fbf9f3` | `#201e1c` |
| Text | `#25231f` | `#e9e4da` |
| Accent | `#a13822` | `#f59579` |

The accent connects the wordmark and engraving with the essay title, chapter headings and links. Fine rules separate entries.

The tab icon uses a transparent silhouette of the whole fruit. A leaf and two open furrows keep it legible at 16 pixels. It follows the browser colour scheme. The complete engraving belongs on the homepage and sharing images.

## Homepage · 印记

The left column holds the wordmark, signature, links, engraving and writing. Guides occupy the right column. The page grows to 1140 CSS pixels. At 820 pixels and below, the engraving sits beside the identity and the writing comes before the guides.

In light mode both columns share one sheet of warm white. In dark mode a change of background falls in the gutter and continues to the bottom of the page. On small screens the darker field starts just above the guide heading and reaches both edges. The two sections grow independently.

A standalone essay links directly by title. Series essays and transcripts each have one link to their section of the reading directory. Each link shows the number of published texts and marks recent additions. Empty sections stay out of view.

The recent list opens in place. It shows the newest additions first, with dates when the list spans more than one publication day. A featured essay appears only once while the list is open.

On desktop, expanding recent additions preserves the guide rows' height. As the reader scrolls, the guide list stops near the top if the entire list fits with at least 16 CSS pixels above and below. It scrolls normally in shorter windows or when the list is closed. At 820 CSS pixels and below, the guides follow the writing in a single column.

The reading directory lists standalone articles first and groups the remaining works by series and episode. The directory can show a single series or form. Desktop filters sit beside the list. On phones the same choices open in the page below the search bar. The active choice uses the accent colour with a line on desktop and a check mark on mobile.

Search covers the whole directory. Clearing the query restores the previous filter. A transcript and an essay from the same episode can appear independently. When both exist, each links to the other. Returning to the directory briefly highlights the title in the accent colour before it returns to the usual text colour. With reduced motion the colour resets in one step.

Each guide row is one link. The name sits on the left and the coverage version aligns with the right edge. In a narrow column the version moves below the name. Both fields and the destination come from the current language’s edition. Guides without that edition are absent. Visitors switch languages once, beside the signature.

The English homepage identifies writing in Chinese before readers open it. Titles and author names retain their original language.

## Reading · 初读

The reading column is at most 48 em wide. Body text ranges from 18 to 20 CSS pixels at default settings, with a line height of 1.7. Paragraphs start flush left. Headings, paragraph breaks and punctuation follow the text.

Newsreader sets the italic wordmark and the upright English game titles. Noto Serif SC sets Chinese titles in the writing list and directory. Controls use Source Sans 3 and system sans fonts. The reading face pairs LXGW WenKai with Georgia. Numerals use Charter or Times New Roman when available, with Newsreader as the fallback.

An essay shows its writing date beside the author. A transcript gives the series, episode, author and original video date. The contents menu stays within the text. Timestamps lead to the original video, including passages where the narration relies on dialogue. The end of a transcript may link to neighbouring episodes and a related essay section.

After the masthead leaves view, the chapter list follows the text in the left margin on screens at least 80 rem wide. Long lists scroll independently. Narrow screens show the current heading and chapter count in a bottom bar with a chapter sheet. Both layouts offer jumps to either end and a return to the previous reading position.

In the directory a split episode has one title and an indented link for each available part. The homepage and adjacent reading links keep each full title.

## Sharing images

The two homepages use the wordmark, signature, engraving and the address for that language. Each essay and transcript has its own 1200 × 630 image. The wordmark and engraving sit above the original title on warm white. The signature and form of the work sit below it. Transcripts include the series and episode.

Keep the book title marks with the enclosed words and avoid splitting English words. Prefer breaks after a full-width colon or comma. A short title can occupy one line. Longer titles have up to three lines, with space between the title, the engraving and the credit. Always show the complete title and author.

## Appearance and navigation

The same half-filled circle switches between light and dark. It sits after the links beside the signature on both homepages and next to the contents menu on reading pages. The site follows the system until a reader chooses a theme. That choice carries across languages and reading pages in the same browser.

Links and buttons have visible keyboard focus. Enter or Space activates the theme button. Escape closes the reading menu or recent list. Without JavaScript the directory, individual texts, system colours and native contents menu remain available.
