import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const commands = [];
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  const { default: command } = await import(pathToFileURL(filePath).href);
  if ('data' in command) {
    commands.push(command.data.toJSON());
    console.log(`📦  Staged: /${command.data.name}`);
  }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

try {
  console.log(`\n🚀  Registering ${commands.length} slash commands to guild ${process.env.GUILD_ID}…`);

  const data = await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands },
  );

  console.log(`✅  Successfully registered ${data.length} commands.\n`);
} catch (error) {
  console.error('❌  Failed to register commands:', error);
}
