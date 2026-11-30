import { cmd, commands } from '../command.js';
import os from "os";
import fs from "fs";
import path from 'path';
import config from '../config.js';
import { fileURLToPath } from 'url';
import { BRAND_DP, BRAND_NAME, getChannelContext } from '../lib/brand.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

cmd({
    pattern: "alive",
    desc: "Check uptime and system status",
    category: "main",
    react: "🚀",
    filename: __filename
},
async (conn, mek, m, { from, quoted, sender, reply }) => {
    try {
        // ⏳ Initial React
        await conn.sendMessage(from, { react: { text: '⏳', key: m.key } });

        const formatUptime = (seconds) => {
            const days = Math.floor(seconds / (3600 * 24));
            const hours = Math.floor((seconds % (3600 * 24)) / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = Math.floor(seconds % 60);
            return `${days}d ${hours}h ${minutes}m ${secs}s`;
        };

        const uptime = formatUptime(process.uptime());
        const RAM = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const platform = os.platform();

        const status = `╭─❖ *${BRAND_NAME}* ❖─╮
│
│ 💚 *ᴀʟɪᴠᴇ & ʀᴜɴɴɪɴɢ*
│ ⏱️ ᴜᴘᴛɪᴍᴇ : *${uptime}*
│ 📟 ʀᴀᴍ : *${RAM} ᴍʙ*
│ 💻 ᴘʟᴀᴛғᴏʀᴍ : *${platform}*
│
╰──────────────────╯
> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴀǫɪʟ*`;

        const contextInfo = getChannelContext(m);
        const imageToSend = { url: BRAND_DP };

        // Image ke saath bhejo, fail ho (catbox down) to simple text
        try {
            await Promise.race([
                conn.sendMessage(from, {
                    image: imageToSend,
                    caption: status,
                    contextInfo
                }, { quoted: mek }),
                new Promise((_, rej) => setTimeout(() => rej(new Error("image timeout")), 8000))
            ]);
        } catch (imgErr) {
            console.log("Alive image failed, sending text:", imgErr.message);
            await conn.sendMessage(from, { text: status, contextInfo }, { quoted: mek });
        }

        // ✅ Success React
        await conn.sendMessage(from, { react: { text: '🟢', key: m.key } });

    } catch (e) {
        console.error("Error in alive command:", e);
        await conn.sendMessage(from, { react: { text: '❌', key: m.key } });
        reply(`❌ System Error: ${e.message}`);
    }
});
