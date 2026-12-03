import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import { BRAND_NAME, getChannelContext } from '../lib/brand.js';

const __filename = fileURLToPath(import.meta.url);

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

        // Aapka naya channel
        const contextInfo = {
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363431150016962@newsletter',
                newsletterName: 'AHMADTech',
                serverMessageId: 143
            }
        };

        // Sirf text message (koi pic nahi)
        await conn.sendMessage(from, { text: msg, contextInfo }, { quoted: mek });

    } catch (e) {
        console.error("Error in ping command:", e);
        reply(`⚠️ Error: ${e.message}`);
    }
});
