# Carambi

[Carambi](https://carambi.com/) is 杨桃’s personal website. It’s home to game guides, [essays](https://carambi.com/zh/read/beginning/) and [video transcripts](https://carambi.com/zh/#scripts).

The [English](https://carambi.com/) and [Chinese](https://carambi.com/zh/) homepages each link to guides in that language. The essays and transcripts are currently in Chinese.

## Run locally

Use Node.js 24 with the included lockfile.

```sh
npm ci
npm run dev
```

The static build uses Chromium to make a sharing image for each essay and transcript. Install the browser once after installing dependencies.

```sh
npx --no-install playwright install --only-shell chromium
npm run build
npm run preview
```

[Design guide](design.md) · [Maintenance](docs/maintenance.md)
