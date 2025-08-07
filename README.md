````markdown
# 🌐 Minecraft Server Status Bot

Discord bot that shows the **Java & Bedrock** Minecraft server status in real-time with a refresh button.

> Developed by **Abo876**

---

## 🚀 Features

- 🔄 Refreshable message with live status
- 🟢 Java & 🛡️ Bedrock support
- 📡 MOTD, version, players, IP, and ports
- 🧊 Shows up to 10 online players (Java)
- ✅ Lightweight & Easy to set up
- 🌐 Uses [mcsrvstat.us API](https://api.mcsrvstat.us)

---

## 📂 Files Overview

- `index.js` – main bot logic  
- `config.js` – configuration file (token + IP info)

---

## ⚙️ Installation

1. Clone the repo or download the files  
2. Run `npm install`  
3. Edit `config.js` with your server info:

```js
const info = {
  token: 'YOUR_DISCORD_BOT_TOKEN',
  ip: 'your.server.ip',
  port: '25565',
  bedrock_port: '19132'
}
````

4. Start the bot:

```bash
node index.js
```

---

## 💬 Usage

Just type:

```
mc
```

or

```
ip
```

The bot will reply with the current status of both **Java** and **Bedrock** servers in an embedded message with a **🔄 Refresh** button.

---

## 🛠 Example Output

* Server Online / Offline / Partially Online
* Java & Bedrock status shown separately
* Live player count (Java only)
* Refresh the status anytime

---

## 📎 Notes

* If you use the bot in multiple servers, make sure it has permission to read/send messages.
* The API may timeout occasionally – handled with error messages.
* You can change the keywords (`mc`, `ip`) in the code easily.

---

## 🤝 Credits

Made with ❤️ by [Abo876](https://discord.gg/yourserver)
