import React from 'react';
import { FileCard } from '@instinct/files';

import banner from './photos/banner.jpg';
import avatar from './photos/avatar.jpg';
import thumb1 from './photos/thumb-1.jpg';
import thumb2 from './photos/thumb-2.jpg';
import thumb3 from './photos/thumb-3.jpg';
import thumb4 from './photos/thumb-4.jpg';
import thumb5 from './photos/thumb-5.jpg';
import thumb6 from './photos/thumb-6.jpg';
import thumb7 from './photos/thumb-7.jpg';

type Channel = {
    key: 'youtube' | 'tiktok' | 'telegram';
    name: string;
    handle: string;
    href: string;
};

const channels: Channel[] = [
    { key: 'youtube', name: 'يوتيوب', handle: '@shuruhatAI', href: 'https://www.youtube.com/@shuruhatAI' },
    { key: 'tiktok', name: 'تيك توك', handle: '@shuruhatai', href: 'https://www.tiktok.com/@shuruhatai' },
    { key: 'telegram', name: 'تيليغرام', handle: 't.me/shuruhatAI', href: 'https://t.me/shuruhatAI' },
];

type Video = {
    id: string;
    title: string;
    duration: string;
    date: string;
    thumb: string;
};

const videos: Video[] = [
    {
        id: 'JITjdTiTNZU',
        title: 'قبل أن تنشر الفيديو… أين سيغادر المشاهد؟',
        duration: '1:00',
        date: '11 دجنبر 2026',
        thumb: thumb7,
    },
    {
        id: 'omT5Nd9Og80',
        title: 'كلود: مهمة كاملة من ملف PDF إلى عرض وExcel خطوة بخطوة',
        duration: '1:11',
        date: '10 دجنبر 2026',
        thumb: thumb1,
    },
    {
        id: 'R_635vO4z34',
        title: 'موقع واحد بدل عشرين تبويبًا… أكثر من 150 أداة مجانية',
        duration: '0:44',
        date: '9 دجنبر 2026',
        thumb: thumb2,
    },
    {
        id: 'XG5lmJuUXeU',
        title: 'نبني تطبيق أندرويد كامل من الهاتف، خطوة بخطوة | الجزء 2',
        duration: '2:09',
        date: '9 دجنبر 2026',
        thumb: thumb3,
    },
    {
        id: 'Qnr2g07qJFs',
        title: 'تطبيق أندرويد كامل من هاتفك... لكن ليس كما تتخيل',
        duration: '2:35',
        date: '9 دجنبر 2026',
        thumb: thumb4,
    },
    {
        id: 'mO7Ef7JPp3w',
        title: 'فريق كامل لقناة يوتيوب… وأنت لم تفتح الحاسوب | Instinct',
        duration: '0:43',
        date: '9 دجنبر 2026',
        thumb: thumb5,
    },
    {
        id: 'PbVg7i0Gkxw',
        title: 'الذكاء الاصطناعي لا يفهم... فكيف يجيبك؟',
        duration: '1:21',
        date: '9 دجنبر 2026',
        thumb: thumb6,
    },
];

const icons: Record<Channel['key'], React.ReactElement> = {
    youtube: (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="1.6" y="5" width="20.8" height="14" rx="4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M10.2 9.3 15.4 12l-5.2 2.7Z" fill="currentColor" />
        </svg>
    ),
    tiktok: (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
                d="M13.6 3.2v9.9a2.9 2.9 0 1 1-2.9-2.9c.24 0 .47.03.69.09V7.9a5.5 5.5 0 1 0 4.7 5.44V8.9a5.1 5.1 0 0 0 3.3 1.2V7.5a3.3 3.3 0 0 1-3.3-3.3h-2.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
        </svg>
    ),
    telegram: (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
                d="M21.2 4.3 2.9 11.2c-.9.3-.9 1.5 0 1.8l4.4 1.5 1.7 5.2c.3.8 1.3.9 1.8.3l2.4-2.7 4.4 3.2c.7.5 1.7.1 1.9-.7l3-14.1c.2-1-.7-1.8-1.7-1.4Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
        </svg>
    ),
};

export function App() {
    return (
        <FileCard lang="ar" className="chan">
            <header className="chan-hero">
                <img className="chan-banner" src={banner} alt="بانر القناة: شروحات AI بالعربي، شروحات الذكاء الاصطناعي خطوة بخطوة" />
                <div className="chan-id">
                    <img className="chan-avatar" src={avatar} alt="شعار القناة: AI وشروحات" />
                    <div className="chan-id-text">
                        <p className="chan-kicker">قناة عربية على يوتيوب</p>
                        <h1 className="chan-name">شروحات AI بالعربي</h1>
                    </div>
                </div>
                <p className="chan-about">
                    قناة عربية تشرح أدوات الذكاء الاصطناعي خطوة بخطوة: من أول استخدام، إلى بناء مشروع كامل. كل فيديو يشرح أداة أو
                    فكرة واحدة بلغة بسيطة، وبأمثلة تقدر تطبقها فوراً.
                </p>
            </header>

            <section className="chan-section" aria-labelledby="chan-channels">
                <h2 className="chan-h2" id="chan-channels">قنواتي</h2>
                <ul className="chan-channels">
                    {channels.map((channel) => (
                        <li key={channel.key}>
                            <a className="chan-channel" href={channel.href} target="_blank" rel="noopener noreferrer">
                                <span className="chan-channel-icon">{icons[channel.key]}</span>
                                <span className="chan-channel-text">
                                    <span className="chan-channel-name">{channel.name}</span>
                                    <bdi className="chan-channel-handle" dir="ltr">{channel.handle}</bdi>
                                </span>
                                <span className="chan-channel-go" aria-hidden="true">↗</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="chan-section" aria-labelledby="chan-videos">
                <h2 className="chan-h2" id="chan-videos">
                    الشروحات
                    <span className="chan-count">{videos.length} فيديوهات</span>
                </h2>
                <ul className="chan-grid">
                    {videos.map((video) => (
                        <li key={video.id} id={`video-${video.id}`}>
                            <a
                                className="chan-video"
                                href={`https://www.youtube.com/shorts/${video.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <span className="chan-thumb">
                                    <img src={video.thumb} alt="" loading="lazy" />
                                    {video.duration ? <bdi className="chan-dur" dir="ltr">{video.duration}</bdi> : null}
                                </span>
                                <span className="chan-vtitle">{video.title}</span>
                                <span className="chan-vdate">{video.date}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>


            <footer className="chan-foot">
                <p>كل الفيديوهات والصور من قناة شروحات AI بالعربي. الروابط تفتح القناة والحساب الأصلي.</p>
                <p className="chan-fresh">آخر تحديث: 11 دجنبر 2026</p>
            </footer>
        </FileCard>
    );
}
