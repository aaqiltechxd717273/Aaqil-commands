import config from '../config.js';
import { cmd } from '../command.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

cmd({
    pattern: "menu",
    alias: ["m", "help", "allmenu", "listcmd", "list", "commands"],
    category: "main",
    react: "👑",
    filename: __filename
},
async (conn, mek, m, { from, reply }) => {
    try {
        const BOT_NAME = config.BOT_NAME || "AHMAD-MD";
        const OWNER = config.OWNER_NAME || "AHMAD HASSAN";
        const MODE = config.MODE || "Public";

        const dec = `
*${BOT_NAME}*

*بِسْمِ اللّٰہِ الرَّحْمٰنِ الرَّحِیمِ*

━━━〔 ✦ INFO ✦ 〕━━━
│ 🤖 Bot : ${BOT_NAME}
│ 👤 Owner : ${OWNER}
│ 🌐 Mode : ${MODE}
│ 🟢 Status : ACTIVE
──────────────

━━━〔 ✦ MAIN ✦ 〕━━━
│ • menu
│ • ping
│ • alive
│ • owner
──────────────

━━━〔 ✦ DOWNLOAD ✦ 〕━━━
│ • play
│ • video
│ • song
│ • ytmp3
│ • ytmp4
──────────────

━━━〔 ✦ GROUP ✦ 〕━━━
│ • tagall
│ • kick
│ • add
│ • promote
│ • demote
──────────────

━━━〔 ✦ TOOLS ✦ 〕━━━
│ • sticker
│ • toimg
│ • tts
──────────────

> *✨ Powered by ${OWNER} ✨*`;

        // Pehle lib/menu.jpg, na mile to online pic
        let menuImage = { url: "https://files.catbox.moe/2maqd9.jpg" };
        try {
            const localMenu = path.join(__dirname, '../lib/menu.jpg');
            if (fs.existsSync(localMenu)) {
                const buf = fs.readFileSync(localMenu);
                if (buf.length > 1000) menuImage = buf;
            }
        } catch (e) {}

        try {
            await conn.sendMessage(from, { image: menuImage, caption: dec }, { quoted: mek });
        } catch (e) {
            await conn.sendMessage(from, { text: dec }, { quoted: mek });
        }

    } catch (e) {
        reply(`Error: ${e.message}`);
    }
});
