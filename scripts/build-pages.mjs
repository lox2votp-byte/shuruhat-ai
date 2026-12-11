#!/usr/bin/env node
// Publishes the built page at the repository root and writes one small page per
// video, plus sitemap.xml and robots.txt. Run after `npm run build` in site-source.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { SITE_URL, CHANNEL_NAME, CHANNEL_URL, DESCRIPTION, esc, jsonld, isoDate, parseVideos, thumbFiles, videoObject } from './site-data.mjs';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'site-source', 'src');
const DIST = path.join(ROOT, 'site-source', 'dist', 'index.html');
const app = await readFile(path.join(SRC, 'App.tsx'), 'utf8');
const videos = parseVideos(app);
const thumbs = thumbFiles(app);

const built = await readFile(DIST, 'utf8');
await writeFile(path.join(ROOT, 'index.html'), built);

// Everything the built page inlines (fonts, images, CSS) so each video page
// looks exactly like the site without loading anything from it.
const styles = [...built.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const extra = `
.player { position: relative; width: 100%; max-width: 340px; margin: 0 auto; aspect-ratio: 9 / 16; border-radius: 14px; overflow: hidden; border: 1px solid var(--chan-card-line); background: #0d2437; }
.player iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.chan-back { display: inline-flex; align-items: center; gap: 6px; color: var(--chan-cyan); text-decoration: none; font-size: 14px; font-weight: 600; }
.chan-back:hover { text-decoration: underline; }
.chan-lead { margin: 0; font-size: 16px; line-height: 1.85; color: var(--ds-ink-2); max-width: 62ch; }
.chan-lead a, .chan-foot a { color: var(--chan-cyan); text-decoration: none; }
.chan-lead a:hover, .chan-foot a:hover { text-decoration: underline; }
`;

const vdir = path.join(ROOT, 'v');
await rm(vdir, { recursive: true, force: true });

const sitemap = [];
for (const video of videos) {
  const iso = isoDate(video.date) || new Date().toISOString().slice(0, 10);
  const dir = path.join(vdir, video.id);
  await mkdir(dir, { recursive: true });
  const page = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#071726" />
    <title>${esc(video.title)} | ${esc(CHANNEL_NAME)}</title>
    <meta name="description" content="${esc(video.title)} — شرح بالعربية من قناة ${esc(CHANNEL_NAME)}. ${esc(DESCRIPTION)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${SITE_URL}/v/${video.id}/" />
    <meta property="og:type" content="video.other" />
    <meta property="og:site_name" content="${esc(CHANNEL_NAME)}" />
    <meta property="og:locale" content="ar_MA" />
    <meta property="og:title" content="${esc(video.title)}" />
    <meta property="og:description" content="${esc(video.title)} — ${esc(CHANNEL_NAME)}" />
    <meta property="og:url" content="${SITE_URL}/v/${video.id}/" />
    <meta property="og:image" content="https://i.ytimg.com/vi/${video.id}/hqdefault.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(video.title)}" />
    <meta name="twitter:description" content="${esc(video.title)} — ${esc(CHANNEL_NAME)}" />
    <meta name="twitter:image" content="https://i.ytimg.com/vi/${video.id}/hqdefault.jpg" />
    <style>${styles}${extra}</style>
    <script type="application/ld+json">
${jsonld({ '@context': 'https://schema.org', '@graph': [videoObject(video, iso)] })}
    </script>
  </head>
  <body>
    <main class="file-card chan">
      <a class="chan-back" href="${SITE_URL}/">→ كل الشروحات</a>
      <header class="chan-hero">
        <h1 class="chan-name">${esc(video.title)}</h1>
        <p class="chan-vdate">${esc(video.date)}${video.duration ? ' · ' + esc(video.duration) : ''}</p>
      </header>
      <div class="player">
        <iframe src="https://www.youtube-nocookie.com/embed/${video.id}" title="${esc(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>
      </div>
      <p class="chan-lead">${esc(video.title)} — فيديو من قناة ${esc(CHANNEL_NAME)}. <a href="https://www.youtube.com/watch?v=${video.id}">شاهده على يوتيوب</a>.</p>
      <footer class="chan-foot">
        <p><a href="${SITE_URL}/">${esc(CHANNEL_NAME)}</a> · <a href="${CHANNEL_URL}">يوتيوب</a> · <a href="https://www.tiktok.com/@shuruhatai">تيك توك</a> · <a href="https://t.me/shuruhatAI">تيليغرام</a></p>
      </footer>
    </main>
  </body>
</html>
`;
  await writeFile(path.join(dir, 'index.html'), page);
  sitemap.push(`  <url>
    <loc>${SITE_URL}/v/${video.id}/</loc>
    <lastmod>${iso}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
}

const newest = videos.map((v) => isoDate(v.date)).filter(Boolean).sort().pop() || new Date().toISOString().slice(0, 10);
await writeFile(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${newest}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
${sitemap.join('\n')}
</urlset>
`);

await writeFile(path.join(ROOT, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`);

console.log(`wrote index.html, ${videos.length} video page(s), sitemap.xml, robots.txt`);
