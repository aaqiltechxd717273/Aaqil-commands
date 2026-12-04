import axios from "axios";
import { cmd } from "../command.js";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);

// 🔗 Naya bot link (purana hata diya)
const BOT_LINK = "https://aaqil-techx.vercel.app/";

cmd({
  pattern: "srepo",
  desc: "GitHub repository ki information fetch karta hai.",
  category: "other",
  react: "🍃",
  filename: __filename
}, async (conn, m, store, { from, args, reply }) => {
  try {
    // ✅ Safe args handling
    const repoName = Array.isArray(args) ? args.join(" ").trim() : "";

    // ❌ Empty check
    if (!repoName) {
      return reply(
        `❌ *GitHub Repo Required!*\n\n` +
        `📌 Format: \`owner/repo\`\n` +
        `💡 Example: \`.srepo facebook/react\`\n\n` +
        `🔗 Bot: ${BOT_LINK}`
      );
    }

    // ✅ Format validation (owner/repo)
    if (!/^[\w.-]+\/[\w.-]+$/.test(repoName)) {
      return reply(
        `❌ *Invalid Format!*\n\n` +
        `Sahi tarika: \`owner/repo\`\n` +
        `💡 Example: \`.srepo torvalds/linux\``
      );
    }

    // 🌐 GitHub API call
    const apiUrl = `https://api.github.com/repos/${repoName}`;
    const { data } = await axios.get(apiUrl, {
      headers: {
        "User-Agent": "AAQIL-MD-Bot",
        "Accept": "application/vnd.github+json"
      },
      timeout: 10000
    });

    // 📝 Response build
    let responseMsg = `📁 *GitHub Repository Info* 📁\n\n`;
    responseMsg += `📌 *Name*: ${data.name}\n`;
    responseMsg += `🔗 *URL*: ${data.html_url}\n`;
    responseMsg += `📝 *Description*: ${data.description || "No description"}\n`;
    responseMsg += `⭐ *Stars*: ${data.stargazers_count}\n`;
    responseMsg += `🍴 *Forks*: ${data.forks_count}\n`;
    responseMsg += `👀 *Watchers*: ${data.watchers_count}\n`;
    responseMsg += `🐛 *Open Issues*: ${data.open_issues_count}\n`;
    responseMsg += `💻 *Language*: ${data.language || "N/A"}\n`;
    responseMsg += `👤 *Owner*: ${data.owner.login}\n`;
    responseMsg += `📅 *Created*: ${new Date(data.created_at).toLocaleDateString()}\n`;
    responseMsg += `🔄 *Updated*: ${new Date(data.updated_at).toLocaleDateString()}\n\n`;
    responseMsg += `🌐 *Bot*: ${BOT_LINK}\n`;
    responseMsg += `> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴀǫɪʟ*`;

    await conn.sendMessage(from, { text: responseMsg }, { quoted: m });

  } catch (error) {
    console.error("GitHub API Error:", error?.message || error);

    // ✅ Proper error messages
    let errMsg = "❌ Unknown error occurred.";
    if (error.response) {
      if (error.response.status === 404) {
        errMsg = `❌ *Repository Not Found!*\n\nCheck karo \`owner/repo\` sahi hai?\n💡 Example: \`.srepo facebook/react\``;
      } else if (error.response.status === 403) {
        errMsg = `⚠️ *GitHub Rate Limit Reached!*\nThodi der baad try karo.`;
      } else {
        errMsg = `❌ GitHub Error: ${error.response.data?.message || error.response.statusText}`;
      }
    } else if (error.code === "ECONNABORTED") {
      errMsg = `⏱️ *Request Timeout!* Internet check karo.`;
    } else if (error.request) {
      errMsg = `🌐 *No Response from GitHub!* Connection check karo.`;
    } else {
      errMsg = `❌ ${error.message}`;
    }

    await reply(`${errMsg}\n\n🔗 ${BOT_LINK}`);
  }
});
