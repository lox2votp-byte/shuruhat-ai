#!/usr/bin/env node
// Keeps the channel page current: reads the channel's public RSS feed, adds any
// video that is not on the page yet (thumbnail, title, duration, date) in the same
// markup and newest-first order as the existing cards, and refreshes the
// "last updated" line. Run from the repository root.
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const CHANNEL_ID = process.env.CHANNEL_ID || 'UCSD-CldbkAYE2KnJ6P7ogiQ';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const ROOT = process.cwd();
const SRC = path.join(ROOT, 'site-source', 'src');
const APP = path.join(SRC, 'App.tsx');
const PHOTOS = path.join(SRC, 'photos');

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const COOKIES = 'CONSENT=YES+cb.20210328-17-p0.en+FX+000; SOCS=CAI';

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const quote = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

function arabicDate(iso) {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(d).reduce((a, p) => (a[p.type] = p.value, a), {});
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

function clock(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

async function get(url, opts = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.9', ...(opts.headers || {}) }, ...opts });
  return res;
}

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

const app = await readFile(APP, 'utf8');
const known = new Set([...app.matchAll(/id:\s*'([\w-]{11})'/g)].map((m) => m[1]));
const entries = await feedEntries();
const fresh = entries.filter((e) => !known.has(e.id)).sort((a, b) => new Date(a.published) - new Date(b.published));

if (!fresh.length) {
  console.log('no new videos');
  process.exit(0);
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
  process.exit(0);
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
