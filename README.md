# 🏠 Home Server Assistant — Discord Bot

A production-ready Discord bot built with **Discord.js v14** for managing and monitoring a personal homelab. Features slash commands, rich embeds, automatic hardware/service alerts, and Minecraft server management.

---

## ✨ Feature Overview

| Command | Description | Admin only |
|---|---|---|
| `/server` | CPU, RAM, Disk, Temperature, Uptime, IP | — |
| `/docker` | List all containers and their status | — |
| `/minecraft` | Server status, players, version, latency | — |
| `/startmc` | Start the Minecraft service | ✅ |
| `/stopmc` | Stop the Minecraft service | ✅ |
| `/restartmc` | Restart the Minecraft service | ✅ |
| `/backupmc` | Zip the world folder into a timestamped archive | ✅ |
| `/services` | Health-check Minecraft, Docker, Gitea, Portfolio | — |

**Automatic Alerts** (sent to a dedicated channel every 5 min):
- 🚨 CPU / RAM / Disk over threshold (default 90 %)
- 🚨 Minecraft server goes offline
- 🚨 Docker daemon stops
- ✅ Recovery notices when services come back online

---

## 📋 Prerequisites

- Ubuntu Server 22.04+ (or any modern Debian-based distro)
- **Node.js 18+** (`node --version`)
- **Docker** installed and running
- **Minecraft Paper** server managed by systemd as the `minecraft` service
- A Discord application + bot token

---

## 🚀 Installation

### 1. Create a Discord Application

1. Go to <https://discord.com/developers/applications> → **New Application**
2. Name it (e.g. *Home Server Assistant*)
3. **Bot** tab → **Add Bot** → **Reset Token** → copy the token
4. Enable **Server Members Intent** and **Message Content Intent** if needed
5. **OAuth2 → URL Generator**: select `bot` + `applications.commands`, grant **Administrator** permission → visit the generated URL to invite the bot to your server

### 2. Collect the IDs you need

Enable **Developer Mode** in Discord (**Settings → Advanced**), then right-click:
- Your **server** → *Copy Server ID* → `GUILD_ID`
- Your bot's **application** page → *Application ID* → `CLIENT_ID`
- Your **#alerts** text channel → *Copy Channel ID* → `ALERT_CHANNEL_ID`

### 3. Set up a dedicated system user (recommended)

```bash
sudo useradd -r -m -d /opt/discord-bot -s /usr/sbin/nologin discordbot
sudo usermod -aG docker discordbot   # Docker socket access
```

### 4. Clone / copy the project

```bash
sudo mkdir -p /opt/discord-bot
sudo cp -r . /opt/discord-bot/
sudo chown -R discordbot:discordbot /opt/discord-bot
```

### 5. Install Node.js (if not already installed)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # should print v20.x.x
```

### 6. Install dependencies

```bash
cd /opt/discord-bot
sudo -u discordbot npm install --omit=dev
```

### 7. Configure environment variables

```bash
sudo -u discordbot cp .env.example .env
sudo -u discordbot nano .env
```

Fill in every value — at minimum:

```dotenv
DISCORD_TOKEN=...
CLIENT_ID=...
GUILD_ID=...
ALERT_CHANNEL_ID=...
MC_WORLD_PATH=/home/user/minecraft/world
MC_BACKUP_PATH=/home/user/backups
```

### 8. Register slash commands

```bash
cd /opt/discord-bot
sudo -u discordbot npm run deploy
```

You should see `✅ Successfully registered 8 commands.`

### 9. Grant passwordless sudo for systemctl (Minecraft only)

The bot needs to run `sudo systemctl start/stop/restart minecraft` without a password:

```bash
sudo visudo -f /etc/sudoers.d/discord-bot
```

Add **exactly**:

```
discordbot ALL=(ALL) NOPASSWD: /bin/systemctl start minecraft, /bin/systemctl stop minecraft, /bin/systemctl restart minecraft
```

Save and exit. Test with:

```bash
sudo -u discordbot sudo systemctl status minecraft
```

### 10. Create the backup directory

```bash
sudo mkdir -p /home/user/backups
sudo chown discordbot:discordbot /home/user/backups
```

---

## 🔧 systemd Service (auto-start on boot)

### Install the unit file

```bash
sudo cp discord-bot.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable discord-bot
sudo systemctl start discord-bot
```

### Check status & logs

```bash
sudo systemctl status discord-bot
sudo journalctl -u discord-bot -f       # live logs
sudo journalctl -u discord-bot -n 100   # last 100 lines
```

---

## 📁 Project Structure

```
discord-bot/
├── src/
│   ├── commands/
│   │   ├── server.js       # /server  — hardware stats
│   │   ├── docker.js       # /docker  — container list
│   │   ├── minecraft.js    # /minecraft — MC status
│   │   ├── startmc.js      # /startmc
│   │   ├── stopmc.js       # /stopmc
│   │   ├── restartmc.js    # /restartmc
│   │   ├── backupmc.js     # /backupmc
│   │   └── services.js     # /services — all services
│   │
│   ├── events/
│   │   ├── ready.js
│   │   └── interactionCreate.js
│   │
│   ├── utils/
│   │   ├── embeds.js       # Shared embed builders & formatters
│   │   ├── permissions.js  # requireAdmin() guard
│   │   └── systemctl.js    # Wrapper around systemctl
│   │
│   ├── monitoring/
│   │   └── alerts.js       # Background health-check loop
│   │
│   ├── index.js            # Entry point
│   └── deploy-commands.js  # One-time command registration
│
├── discord-bot.service     # systemd unit
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| `DISCORD_TOKEN` | **required** | Bot token from the Developer Portal |
| `CLIENT_ID` | **required** | Application / Client ID |
| `GUILD_ID` | **required** | Your Discord server ID |
| `ALERT_CHANNEL_ID` | **required** | Channel for automatic alerts |
| `MC_HOST` | `localhost` | Minecraft server host |
| `MC_PORT` | `25565` | Minecraft server port |
| `MC_WORLD_PATH` | `/home/user/minecraft/world` | Path to world folder |
| `MC_BACKUP_PATH` | `/home/user/backups` | Path for zip archives |
| `GITEA_URL` | `http://localhost:3000` | Gitea base URL |
| `PORTFOLIO_URL` | `http://localhost:80` | Portfolio website URL |
| `MONITOR_INTERVAL` | `300000` | Alert check interval (ms) |
| `CPU_THRESHOLD` | `90` | CPU alert threshold (%) |
| `RAM_THRESHOLD` | `90` | RAM alert threshold (%) |
| `DISK_THRESHOLD` | `90` | Disk alert threshold (%) |

---

## 🔒 Security Notes

- The bot user **only** has passwordless sudo for the three specific `minecraft` systemctl commands — nothing else.
- The systemd unit runs as a dedicated low-privilege user (`discordbot`) with `NoNewPrivileges` and a read-only filesystem except for the project and backup directories.
- All slash commands that execute system actions require Discord **Administrator** permission.
- Never commit your `.env` file — it's listed in `.gitignore`.

---

## 🛠️ Troubleshooting

| Issue | Fix |
|---|---|
| `permission denied` on Docker socket | `sudo usermod -aG docker discordbot` then re-login / restart service |
| Slash commands not appearing | Re-run `npm run deploy`; commands may take up to 1 hour to propagate globally |
| `lm-sensors` not found for temperature | `sudo apt install lm-sensors && sudo sensors-detect` |
| Backup fails with `ENOENT` | Check `MC_WORLD_PATH` in `.env` matches the actual world folder |
| Bot restarts constantly | Check `journalctl -u discord-bot -n 50` for the real error |

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `discord.js` | Discord API wrapper |
| `dotenv` | `.env` loading |
| `systeminformation` | CPU, RAM, Disk, Temp metrics |
| `dockerode` | Docker daemon API client |
| `minecraft-server-util` | Minecraft server ping |
| `archiver` | Zip archive creation |
| `node-fetch` | HTTP health checks |
