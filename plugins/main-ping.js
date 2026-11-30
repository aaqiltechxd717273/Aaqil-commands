import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import axios from 'axios';
import { BRAND_DP, BRAND_NAME, getChannelContext } from '../lib/brand.js';

const __filename = fileURLToPath(import.meta.url);

// Image pehle download hoti hai (4 sec limit) aur yaad rakhi jati hai,
// is se ping fast aati hai aur catbox down ho to bot atakta nahi.
let imageCache = null;
const getImage = async () => {
    if (imageCache) return imageCache;
    try {
        const res = await axios.get(BRAND_DP, { responseType: 'arraybuffer', timeout: 4000 });
        const buf = Buffer.from(res.data);
        if (buf.length > 1000) { imageCache = buf; return buf; }
    } catch (e) {
        console.log("Ping image download failed:", e.message);
    }
    return null;
};
getImage().then(() => {}).catch(() => {});

cmd({
    pattern: "ping",
    alias: ["speed", "pong", "ping2"],
    use: '.ping',
    desc: "Check bot's response time.",
    category: "main",
    react: "🏓",
    filename: __filename
},
async (conn, mek, m, { from, reply }) => {
    try {
        const start = Date.now();
        await conn.sendMessage(from, { react: { text: '⚡', key: mek.key } });
        const ms = Date.now() - start;

        const level = ms < 150 ? '🟢 ᴇxᴄᴇʟʟᴇɴᴛ' : ms < 400 ? '🟡 ɢᴏᴏᴅ' : '🔴 sʟᴏᴡ';

        const msg = `╭─❖ *${BRAND_NAME}* ❖─╮
│
│ 🏓 *ᴘᴏɴɢ!*
│ ⚡ sᴘᴇᴇᴅ : *${ms} ᴍs*
│ 📶 sᴛᴀᴛᴜs : ${level}
│
╰──────────────────╯
> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴀǫɪʟ*`;

        const contextInfo = getChannelContext(m);

        const buf = await getImage();
        if (buf) {
            try {
                await conn.sendMessage(from, { image: buf, caption: msg, contextInfo }, { quoted: mek });
                return;
            } catch (e) {
                console.log("Ping image send failed:", e.message);
            }
        }
        await conn.sendMessage(from, { text: msg, contextInfo }, { quoted: mek });

    } catch (e) {
        console.error("Error in ping command:", e);
        reply(`⚠️ Error: ${e.message}`);
    }
});
