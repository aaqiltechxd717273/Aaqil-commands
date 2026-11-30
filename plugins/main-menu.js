import config from '../config.js';
import { cmd, commands } from '../command.js';
import path from 'path';
import os from "os";
import fs from 'fs';
import { spawn } from 'child_process';
import { runtime } from '../lib/functions.js';
import axios from 'axios';
import { fileURLToPath } from 'url';
import { BRAND_DP, getChannelContext } from '../lib/brand.js';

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

// --- AAQIL MD MENU STYLE (category blocks) ---
const formatCategory = (category, cmds, prefix) => {
    const validCmds = cmds.filter(cmd => cmd.pattern && cmd.pattern.trim() !== '');
    if (validCmds.length === 0) return '';

    const catName = toSmallCaps(category);
    const body = validCmds.map(cmd => `│ ◦ ${prefix}${toSmallCaps(cmd.pattern)}`).join('\n');
    return `\n┏▣ ◈ *${catName}* ◈\n${body}\n┗▣\n`;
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
    react: "📜",
    filename: __filename
},
async (conn, mek, m, { from, pushname, reply }) => {
    try {
        const prefix = config.PREFIX || '.';
        const categories = [...new Set(Object.values(commands).map(c => c.category))].filter(Boolean);
        let menuSections = '';
        categories.forEach(cat => {
            const catCmds = Object.values(commands).filter(c => c.category === cat);
            menuSections += formatCategory(cat, catCmds, prefix);
        });

        const BOT_NAME = config.BOT_NAME || "AAQIL MD";
        const OWNER = config.OWNER_NAME || "AAQIL MD";
        const uptime = runtime(process.uptime());
        const ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const totalRam = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);

        const dec = `┏━━━━━━━━━━━━━━━━━━━━┓
┃ ✧ *${BOT_NAME}* ✧
┗━━━━━━━━━━━━━━━━━━━━┛

╭──❮ ${toSmallCaps('bot info')} ❯──╮
│ ✦ ${toSmallCaps('user')} : *${pushname || 'User'}*
│ ✦ ${toSmallCaps('owner')} : ${OWNER}
│ ✦ ${toSmallCaps('prefix')} : [ ${prefix} ]
│ ✦ ${toSmallCaps('mode')} : ${config.MODE || "public"}
│ ✦ ${toSmallCaps('uptime')} : ${uptime}
│ ✦ ${toSmallCaps('commands')} : ${Object.keys(commands).length}
│ ✦ ${toSmallCaps('ram')} : ${ramUsed} MB / ${totalRam} GB
╰━━━━━━━━━━━━━━━━━━━╯
${menuSections}
> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴀǫɪʟ*`;

        const menuImage = { url: BRAND_DP };
        const contextInfo = getChannelContext(m);

        // 1. Menu Image Send with Caption (channel shown on top)
        try {
            await conn.sendMessage(from, {
                image: menuImage,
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

        // 2. Voice Note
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
