import 'dotenv/config';
import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';
import { startMonitoring } from './monitoring/alerts.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Client ────────────────────────────────────────────────────────────────────
const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.commands = new Collection();

// ── Load Commands ─────────────────────────────────────────────────────────────
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  const { default: command } = await import(pathToFileURL(filePath).href);

  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
    console.log(`✅  Loaded command: /${command.data.name}`);
  } else {
    console.warn(`⚠️   Skipping ${file} — missing "data" or "execute".`);
  }
}

// ── Load Events ───────────────────────────────────────────────────────────────
const eventsPath = join(__dirname, 'events');
const eventFiles = readdirSync(eventsPath).filter(f => f.endsWith('.js'));

for (const file of eventFiles) {
  const filePath = join(eventsPath, file);
  const { default: event } = await import(pathToFileURL(filePath).href);

  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
  console.log(`✅  Loaded event: ${event.name}`);
}

// ── Login ─────────────────────────────────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN).then(() => {
  // Start background monitoring only after the client is ready
  client.once('ready', () => startMonitoring(client));
});

// ── Unhandled Rejections ──────────────────────────────────────────────────────
process.on('unhandledRejection', error => {
  console.error('Unhandled promise rejection:', error);
});
