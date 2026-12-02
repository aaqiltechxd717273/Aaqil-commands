import config from '../config.js';
import { cmd, commands } from '../command.js';
import path from 'path';
import os from "os";
import fs from 'fs';
import { spawn } from 'child_process';
import { runtime } from '../lib/functions.js';
import axios from 'axios';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function for small caps text
const toSmallCaps = (text) => {
    if (!text || typeof text !== 'string') return '';
    const smallCapsMap = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ғ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
        'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
        's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ'
    };
    return text.toLowerCase().split('').map(char => smallCapsMap[char] || char).join('');
};

// --- NEW STYLISH CATEGORY DESIGN ---
const formatCategory = (category, cmds) => {
    const validCmds = cmds.filter(cmd => cmd.pattern && cmd.pattern.trim() !== '');
    if (validCmds.length === 0) return '';

    const catName = toSmallCaps(category).toUpperCase();
    const icon = {
        main: '🏠', owner: '👑', download: '📥', group: '👥', utility: '🔧',
        audio: '🎵', misc: '📦', other: '📂', settings: '⚙️', setting: '⚙️',
        search: '🔍', tools: '🛠️', reading: '📖', moderation: '🛡️',
        hayasong: '🎶', haya: '🌸', hack: '💻', fun: '🎮', ai: '🤖', 'ai-pro': '🧠'
    }[category.toLowerCase()] || '✦';

    let title = `┏━━❰ ${icon} ${catName} ❱━━┓\n`;
    let body = validCmds.map(c => `┃ ▸ ${toSmallCaps(c.pattern)}`).join('\n');
    let footer = `┗━━━━━━━━━━━━━┛\n`;

    return `${title}${body}\n${footer}\n`;
};

// --- RANDOM NEWSLETTER CHANNELS (3 channels) ---
const NEWSLETTER_CHANNELS = [
    { jid: '120363427280163261@newsletter', name: 'AAQILTech' },
    { jid: '120363431481085222@newsletter', name: 'AAQILTech' },
    { jid: '120363426472060176@newsletter', name: 'AAQILTech' }
];

let lastNewsletterIndex = -1;
const getRandomNewsletter = () => {
    let idx;
    do {
        idx = Math.floor(Math.random() * NEWSLETTER_CHANNELS.length);
    } while (idx === lastNewsletterIndex && NEWSLETTER_CHANNELS.length > 1);
    lastNewsletterIndex = idx;
    return NEWSLETTER_CHANNELS[idx];
};

// --- VOICE NOTE SUPPORT ---
const MENU_AUDIO_URL = "https://files.catbox.moe/yvvzji.mp3";
let cachedVoice = null;

const findFfmpegPaths = async () => {
    const list = [];
    if (process.env.FFMPEG_PATH) list.push(process.env.FFMPEG_PATH);
    list.push('ffmpeg');
    for (const pkg of ['ffmpeg-static', '@ffmpeg-installer/ffmpeg']) {
        try {
            const mod = await import(pkg);
            const p = mod.default?.path || mod.default || mod.path;
            if (typeof p === 'string') list.push(p);
        } catch (e) {}
    }
    return list;
};

const runFfmpeg = (bin, inputBuffer) => new Promise((resolve) => {
    try {
        const ff = spawn(bin, [
            '-i', 'pipe:0',
            '-vn',
            '-c:a', 'libopus',
            '-b:a', '64k',
            '-ar', '48000',
            '-ac', '1',
            '-application', 'voip',
            '-f', 'ogg',
            'pipe:1'
        ]);
        const chunks = [];
        let failed = false;
        ff.stdout.on('data', (d) => chunks.push(d));
        ff.stderr.on('data', () => {});
        ff.on('error', () => { failed = true; resolve(null); });
        ff.on('close', (code) => {
            if (failed) return;
            const out = Buffer.concat(chunks);
            const ok = code === 0 && out.length > 1000 && out.slice(0, 4).toString() === 'OggS';
            resolve(ok ? out : null);
        });
        ff.stdin.on('error', () => {});
        ff.stdin.end(inputBuffer);
    } catch (e) {
        resolve(null);
    }
});

const toOpus = async (inputBuffer) => {
    for (const bin of await findFfmpegPaths()) {
        const out = await runFfmpeg(bin, inputBuffer);
        if (out) return out;
    }
    return null;
};

const getVoiceNote = async () => {
    if (cachedVoice) return cachedVoice;
    const res = await axios.get(MENU_AUDIO_URL, { responseType: 'arraybuffer', timeout: 20000 });
    const mp3 = Buffer.from(res.data);

    const opus = await toOpus(mp3);
    if (opus) {
        cachedVoice = { buffer: opus, mimetype: 'audio/ogg; codecs=opus', ptt: true };
    } else {
        console.log("ffmpeg not found - install it: npm i ffmpeg-static");
        cachedVoice = { buffer: mp3, mimetype: 'audio/mpeg', ptt: false };
    }
    return cachedVoice;
};

cmd({
    pattern: "menu",
    alias: ["m", "help", "allmenu", "listcmd", "list", "commands"],
    category: "main",
    react: "👑",
    filename: __filename
},
async (conn, mek, m, { from, pushname, reply }) => {
    try {
        const allCats = [...new Set(Object.values(commands).map(c => c.category))].filter(Boolean);

        const MENU_ORDER = [
            'main', 'owner', 'download', 'group', 'utility', 'audio', 'misc', 'other',
            'settings', 'setting', 'search', 'tools', 'reading', 'moderation',
            'hayasong', 'haya', 'hack', 'fun', 'ai', 'ai-pro'
        ];

        const orderedCats = MENU_ORDER.filter(c => allCats.includes(c));
        const restCats = allCats.filter(c => !MENU_ORDER.includes(c));
        const categories = [...orderedCats, ...restCats];

        const PLAY_FIRST = ['play', 'play2', 'play3', 'video', 'song', 'ytmp3', 'ytmp4'];
        const sortCmds = (cat, list) => {
            if (cat !== 'download') return list;
            const rank = (c) => {
                const i = PLAY_FIRST.indexOf((c.pattern || '').toLowerCase());
                return i === -1 ? PLAY_FIRST.length : i;
            };
            return [...list].sort((a, b) => rank(a) - rank(b));
        };

        let menuSections = '';
        categories.forEach(cat => {
            const catCmds = sortCmds(cat, Object.values(commands).filter(c => c.category === cat));
            menuSections += formatCategory(cat, catCmds);
        });

        const BOT_NAME = config.BOT_NAME || "AAQIL-MD";
        const uptime = runtime(process.uptime());
        const ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const totalRam = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);

        // --- NEW STYLISH HEADER ---
        let dec = `
╔═══════════════════════╗
   ✨ ${toSmallCaps(BOT_NAME)} ✨
╚═══════════════════════╝

   *بِسْمِ اللّٰہِ الرَّحْمٰنِ الرَّحِیْمِ*
   *اِیَّاکَ نَعۡبُدُ وَ اِیَّاکَ نَسۡتَعِیۡن* ☝️

╭───〔 📊 sʏsᴛᴇᴍ ɪɴғᴏ 〕───╮
│
│  🤖 ʙᴏᴛ     » ${toSmallCaps(BOT_NAME)}
│  👤 ᴏᴡɴᴇʀ   » ${toSmallCaps(config.OWNER_NAME || "AAQIL")}
│  ⏱️ ᴜᴘᴛɪᴍᴇ  » ${uptime}
│  📜 ᴄᴍᴅs    » ${Object.keys(commands).length}
│  🌐 ᴍᴏᴅᴇ    » ${toSmallCaps(config.MODE || "Public")}
│  💻 ᴘʟᴀᴛғᴏʀᴍ » ${toSmallCaps(os.type())}
│  🖥️ ʀᴀᴍ    » ${ramUsed} MB / ${totalRam} GB
│  🟢 sᴛᴀᴛᴜs  » ᴀᴄᴛɪᴠᴇ
│
╰────────────────────╯

${menuSections}
╔═══════════════════════╗
   ✨ ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴀǫɪʟ ✨
╚═══════════════════════╝`;

        let imageToUse = "https://files.catbox.moe/2maqd9.jpg";

        // 🔀 RANDOM NEWSLETTER PICK
        const newsletter = getRandomNewsletter();

        const contextInfo = { 
            mentionedJid: [m.sender], 
            forwardingScore: 999, 
            isForwarded: true, 
            forwardedNewsletterMessageInfo: { 
                newsletterJid: newsletter.jid, 
                newsletterName: newsletter.name, 
                serverMessageId: 143 
            } 
        };

        // Send menu with image URL directly (no local lib/menu.jpg)
        try {
            await conn.sendMessage(from, { 
                image: { url: imageToUse },
                caption: dec, 
                contextInfo 
            }, { quoted: mek });
        } catch (imgErr) {
            console.log("Menu image failed, sending text menu:", imgErr.message);
            await conn.sendMessage(from, { 
                text: dec, 
                contextInfo 
            }, { quoted: mek });
        }

        // Voice Note
        try {
            const voice = await getVoiceNote();
            await conn.sendMessage(from, {
                audio: voice.buffer,
                mimetype: voice.mimetype,
                ptt: voice.ptt
            }, { quoted: mek });
        } catch (audioErr) {
            console.log("Menu voice note failed, skipping:", audioErr.message);
        }

    } catch (e) { 
        reply(`Error: ${e.message}`); 
    } 
});
