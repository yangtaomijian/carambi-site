# Carambi

Carambi is the personal site of 杨桃. The [English homepage](https://carambi.com/) and [中文首页](https://carambi.com/zh/) link to independently maintained game guides. Essays and video transcripts appear in their original language. The [first essay](https://carambi.com/zh/read/beginning/) and the [video transcripts](https://carambi.com/zh/#scripts) are in Chinese.

## Local site

Use Node.js 24 and the committed npm lockfile in a clean checkout.

```sh
npm ci
npm run dev
npm run build
npm test
npx --no-install playwright install --only-shell chromium webkit
npm run test:browser
npm run preview
```

The static site in `dist/` is the only Pages artifact. The public repository must contain only approved material. Keep author files and local review outputs outside the set of files submitted for publication.

Read the [design guide](design.md) and [maintenance notes](docs/maintenance.md) for language, writing, fonts, verification and release procedures.
