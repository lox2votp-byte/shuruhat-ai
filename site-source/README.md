# shuruhat-ai

الموقع العام لقناة **شروحات AI بالعربي** على يوتيوب: البانر، الصورة، روابط القنوات (يوتيوب، تيك توك، تيليغرام)، وكل فيديوهات الشروحات.

Public static site for the YouTube channel شروحات AI بالعربي. Arabic RTL, dark theme, Cairo font.

## How this repository is laid out

- `index.html` at the repository root is the **built, self-contained page** (all CSS, JS, images and fonts inlined). GitHub Pages serves this file.
- `site-source/` is the React + Vite project that produces it.

## Rebuild and redeploy

```bash
cd site-source
npm install
npm run build          # writes site-source/dist/index.html
cp dist/index.html ../index.html
```

Commit the new root `index.html`; GitHub Pages redeploys automatically (usually under a minute).

## Notes

- Free GitHub Pages, public repository, no custom domain: https://lox2votp-byte.github.io/shuruhat-ai/
- The same page also exists as an Instinct File (https://files.instinct.com/svdcgo2kofpc-ai) which shows an extra Instinct header bar; this repository is the version without it.
