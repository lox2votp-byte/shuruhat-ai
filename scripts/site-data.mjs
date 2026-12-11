// Shared facts about the site: where it lives, what it says, and how to read
// the video list out of the React source.
export const SITE_URL = 'https://lox2votp-byte.github.io/shuruhat-ai';
export const CHANNEL_NAME = 'شروحات AI بالعربي';
export const CHANNEL_URL = 'https://www.youtube.com/@shuruhatAI';
export const DESCRIPTION =
  'قناة عربية تشرح أدوات الذكاء الاصطناعي خطوة بخطوة: من أول استخدام، إلى بناء مشروع كامل. كل فيديو يشرح أداة أو فكرة واحدة بلغة بسيطة، وبأمثلة تقدر تطبقها فوراً.';
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];

const unescapeJs = (s) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\');

export function parseVideos(app) {
  const start = app.indexOf('const videos: Video[] = [');
  if (start < 0) throw new Error('videos array not found');
  const end = app.indexOf('];', start);
  const block = app.slice(start, end);
  const out = [];
  const re = /\{\s*id: '([\w-]{11})',\s*title: '((?:\\.|[^'\\])*)',\s*duration: '((?:\\.|[^'\\])*)',\s*date: '((?:\\.|[^'\\])*)',\s*thumb: (\w+),/g;
  for (const m of block.matchAll(re)) {
    out.push({ id: m[1], title: unescapeJs(m[2]), duration: unescapeJs(m[3]), date: unescapeJs(m[4]), thumbVar: m[5] });
  }
  return out;
}

export function thumbFiles(app) {
  const map = {};
  for (const m of app.matchAll(/import (thumb\d+) from '\.\/photos\/(thumb-\d+\.jpg)';/g)) map[m[1]] = m[2];
  return map;
}

export function isoDate(arabic) {
  const m = arabic.match(/(\d{1,2})\s+(\S+)\s+(\d{4})/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2]) + 1;
  if (!month) return null;
  return `${m[3]}-${String(month).padStart(2, '0')}-${String(Number(m[1])).padStart(2, '0')}`;
}

export function isoDuration(clock) {
  const m = String(clock || '').match(/^(\d+):(\d{2})$/);
  if (!m) return undefined;
  const mins = Number(m[1]);
  const secs = Number(m[2]);
  const parts = [];
  if (mins >= 60) {
    parts.push(`${Math.floor(mins / 60)}H`);
    if (mins % 60) parts.push(`${mins % 60}M`);
  } else if (mins) {
    parts.push(`${mins}M`);
  }
  if (secs) parts.push(`${secs}S`);
  return 'PT' + (parts.join('') || '0S');
}

export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const jsonld = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

export function videoObject(video, iso) {
  return {
    '@type': 'VideoObject',
    '@id': `${SITE_URL}/v/${video.id}/#video`,
    name: video.title,
    description: video.title,
    thumbnailUrl: [`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`],
    uploadDate: iso,
    duration: isoDuration(video.duration),
    embedUrl: `https://www.youtube.com/embed/${video.id}`,
    contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
    url: `${SITE_URL}/v/${video.id}/`,
    inLanguage: 'ar',
    isFamilyFriendly: true,
    publisher: { '@type': 'Organization', name: CHANNEL_NAME, url: CHANNEL_URL },
  };
}
