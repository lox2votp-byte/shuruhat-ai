#!/usr/bin/env node
// Keeps the channel page current: reads the channel's public RSS feed, adds any
// video that is not on the page yet (thumbnail, title, duration, date) in the same
// markup and newest-first order as the existing cards, refreshes the "last updated"
// line, and regenerates the page's SEO head and its no-JavaScript fallback.
// Run from the repository root.
import { execFileSync } from 'node:child_process';
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  CHANNEL_NAME, CHANNEL_URL, DESCRIPTION, MONTHS, SITE_URL,
  esc, isoDate, jsonld, parseVideos, videoObject,
} from './site-data.mjs';

const CHANNEL_ID = process.env.CHANNEL_ID || 'UCSD-CldbkAYE2KnJ6P7ogiQ';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const ROOT = process.cwd();
const SRC = path.join(ROOT, 'site-source', 'src');
const APP = path.join(SRC, 'App.tsx');
const PHOTOS = path.join(SRC, 'photos');
const INDEX = path.join(ROOT, 'site-source', 'index.html');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const COOKIES = 'CONSENT=YES+cb.20210328-17-p0.en+FX+000; SOCS=CAI';

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const quote = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

function arabicDate(iso) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date(iso)).reduce((a, p) => (a[p.type] = p.value, a), {});
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

function clock(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const get = (url, opts = {}) => fetch(url, {
  headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.9', ...(opts.headers || {}) },
  ...opts,
});

async function feedEntries() {
  const res = await get(FEED);
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const xml = await res.text();
  const out = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const block = m[1];
    const id = block.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = block.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const published = block.match(/<published>([^<]+)<\/published>/)?.[1];
    if (id && title && published) out.push({ id, title: decode(title).trim(), published });
  }
  return out;
}

async function duration(id) {
  for (const url of [`https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/watch?v=${id}`]) {
    try {
      const res = await get(url, { headers: { Cookie: COOKIES } });
      if (!res.ok) continue;
      const html = await res.text();
      const at = html.indexOf('"videoDetails"');
      if (at < 0) continue;
      const seg = html.slice(at, at + 2000);
      const vid = seg.match(/"videoId":"([\w-]{11})"/)?.[1];
      const len = seg.match(/"lengthSeconds":"(\d+)"/)?.[1];
      if (vid === id && len) return clock(len);
    } catch (err) {
      console.error(`duration ${id}: ${err.message}`);
    }
  }
  return '';
}

async function thumbnail(id, index) {
  for (const name of ['maxresdefault', 'sddefault', 'oar2', 'hqdefault']) {
    try {
      const res = await get(`https://i.ytimg.com/vi/${id}/${name}.jpg`);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 5000) continue;
      const raw = path.join(PHOTOS, `.raw-${index}.jpg`);
      await writeFile(raw, buf);
      const file = `thumb-${index}.jpg`;
      try {
        // Vertical 9:16 card image: the video frame centred on a blurred fill.
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-filter_complex',
          '[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,gblur=sigma=28[bg];[0:v]scale=720:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2',
          '-frames:v', '1', '-q:v', '3', path.join(PHOTOS, file)], { stdio: 'inherit' });
        await access(path.join(PHOTOS, file));
      } catch {
        // No ffmpeg: keep the plain YouTube frame; CSS crops it to the card shape.
        await writeFile(path.join(PHOTOS, file), buf);
      }
      return file;
    } catch (err) {
      console.error(`thumb ${id}/${name}: ${err.message}`);
    }
  }
  return null;
}

async function syncVideos() {
  const app = await readFile(APP, 'utf8');
  const known = new Set(parseVideos(app).map((v) => v.id));
  const fresh = (await feedEntries())
    .filter((e) => !known.has(e.id))
    .sort((a, b) => new Date(a.published) - new Date(b.published));
  if (!fresh.length) {
    console.log('no new videos');
    return;
  }

  const numbers = [...app.matchAll(/thumb-(\d+)\.jpg/g)].map((m) => Number(m[1]));
  let next = numbers.length ? Math.max(...numbers) + 1 : 1;

  const imports = [];
  const cards = [];
  for (const entry of fresh) {
    const file = await thumbnail(entry.id, next);
    if (!file) {
      console.log(`skipped ${entry.id}: no thumbnail`);
      continue;
    }
    const varName = `thumb${next}`;
    imports.push(`import ${varName} from './photos/${file}';`);
    const dur = await duration(entry.id);
    cards.push([
      '    {',
      `        id: ${quote(entry.id)},`,
      `        title: ${quote(entry.title)},`,
      `        duration: ${quote(dur)},`,
      `        date: ${quote(arabicDate(entry.published))},`,
      `        thumb: ${varName},`,
      '    },',
    ].join('\n'));
    next += 1;
  }
  if (!cards.length) {
    console.log('nothing usable to add');
    return;
  }

  let out = app;
  const lastImport = [...out.matchAll(/^import thumb\d+ from '\.\/photos\/thumb-\d+\.jpg';$/gm)].pop();
  if (!lastImport) throw new Error('thumbnail imports not found in App.tsx');
  const cut = lastImport.index + lastImport[0].length;
  out = out.slice(0, cut) + '\n' + imports.join('\n') + out.slice(cut);

  const anchor = out.indexOf('const videos: Video[] = [');
  if (anchor < 0) throw new Error('videos array not found in App.tsx');
  const insertAt = anchor + 'const videos: Video[] = ['.length;
  out = out.slice(0, insertAt) + '\n' + cards.join('\n') + out.slice(insertAt);

  out = out.replace(/(آخر تحديث:\s*)([^<]+)/, `$1${arabicDate(new Date().toISOString())}`);

  // The duration badge only renders when a duration is known.
  out = out.replace(
    '<bdi className="chan-dur" dir="ltr">{video.duration}</bdi>',
    '{video.duration ? <bdi className="chan-dur" dir="ltr">{video.duration}</bdi> : null}',
  );

  await writeFile(APP, out);
  console.log(`added ${cards.length} video(s): ${fresh.map((e) => e.id).join(', ')}`);
}

function headBlock(videos) {
  const graph = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: CHANNEL_NAME,
      description: DESCRIPTION,
      inLanguage: 'ar',
      publisher: { '@type': 'Organization', name: CHANNEL_NAME, url: CHANNEL_URL },
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#videos`,
      name: 'الشروحات',
      numberOfItems: videos.length,
      itemListElement: videos.map((v, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: videoObject(v, isoDate(v.date) || undefined),
      })),
    },
  ];
  return `    <!-- seo:start — generated by scripts/update-videos.mjs -->
    <meta name="description" content="${esc(DESCRIPTION)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${SITE_URL}/" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(CHANNEL_NAME)}" />
    <meta property="og:locale" content="ar_MA" />
    <meta property="og:title" content="${esc(CHANNEL_NAME)}" />
    <meta property="og:description" content="${esc(DESCRIPTION)}" />
    <meta property="og:url" content="${SITE_URL}/" />
    <meta property="og:image" content="${SITE_URL}/og-banner.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(CHANNEL_NAME)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(CHANNEL_NAME)}" />
    <meta name="twitter:description" content="${esc(DESCRIPTION)}" />
    <meta name="twitter:image" content="${SITE_URL}/og-banner.jpg" />
    <script type="application/ld+json">
${jsonld({ '@context': 'https://schema.org', '@graph': graph })}
    </script>
    <!-- seo:end -->`;
}

function bodyBlock(videos) {
  const items = videos
    .map((v) => `        <li><a href="${SITE_URL}/v/${v.id}/">${esc(v.title)}</a> — ${esc(v.date)}</li>`)
    .join('\n');
  return `    <!-- seo:body:start — generated by scripts/update-videos.mjs -->
    <noscript>
      <div style="max-width:1040px;margin:0 auto;padding:36px;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#eef6fb;background:#071726">
        <h1 style="font-size:28px;margin:0 0 12px">${esc(CHANNEL_NAME)}</h1>
        <p style="color:#a7bccd;line-height:1.8;margin:0 0 20px">${esc(DESCRIPTION)}</p>
        <ul style="line-height:2;padding-inline-start:20px">
${items}
        </ul>
        <p style="margin-top:20px"><a href="${CHANNEL_URL}" style="color:#35c6e6">قناة يوتيوب</a> · <a href="https://www.tiktok.com/@shuruhatai" style="color:#35c6e6">تيك توك</a> · <a href="https://t.me/shuruhatAI" style="color:#35c6e6">تيليغرام</a></p>
      </div>
    </noscript>
    <!-- seo:body:end -->`;
}

async function writeSeo() {
  const app = await readFile(APP, 'utf8');
  const videos = parseVideos(app);
  const html = await readFile(INDEX, 'utf8');
  let out = html
    .replace(/<!-- seo:start[\s\S]*?<!-- seo:end -->/, headBlock(videos))
    .replace(/<!-- seo:body:start[\s\S]*?<!-- seo:body:end -->/, bodyBlock(videos));
  if (!/<!-- seo:start/.test(html)) throw new Error('seo markers missing from site-source/index.html');
  await writeFile(INDEX, out);
  console.log(`seo head refreshed for ${videos.length} video(s)`);
}

await syncVideos();
await writeSeo();
