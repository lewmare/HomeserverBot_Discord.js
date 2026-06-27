import { SlashCommandBuilder } from 'discord.js';
import Docker from 'dockerode';
import { baseEmbed, COLORS } from '../utils/embeds.js';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

export default {
  data: new SlashCommandBuilder()
    .setName('docker')
    .setDescription('🐳 Show running Docker containers and their status'),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const containers = await docker.listContainers({ all: true });

      const running = containers.filter(c => c.State === 'running');
      const stopped = containers.filter(c => c.State !== 'running');

      const embed = baseEmbed(running.length > 0 ? COLORS.info : COLORS.warning)
        .setTitle('🐳  Docker Containers')
        .setDescription(
          `**${running.length}** running  •  **${stopped.length}** stopped  •  **${containers.length}** total`,
        );

      // ── Running containers ────────────────────────────────────────────────
      if (running.length > 0) {
        const runningLines = running.map(c => {
          const name   = c.Names[0]?.replace(/^\//, '') ?? 'unknown';
          const image  = c.Image.split(':')[0];
          const status = c.Status;
          const ports  = c.Ports
            .filter(p => p.PublicPort)
            .map(p => `${p.PublicPort}→${p.PrivatePort}`)
            .join(', ') || 'none';
          return `🟢 **${name}**\n> Image: \`${image}\`  |  Ports: \`${ports}\`\n> ${status}`;
        });

        embed.addFields({
          name: '✅  Running',
          value: runningLines.join('\n\n').slice(0, 1024),
          inline: false,
        });
      }

      // ── Stopped containers ────────────────────────────────────────────────
      if (stopped.length > 0) {
        const stoppedLines = stopped.map(c => {
          const name   = c.Names[0]?.replace(/^\//, '') ?? 'unknown';
          const status = c.Status;
          return `🔴 **${name}** — ${status}`;
        });

        embed.addFields({
          name: '🛑  Stopped / Exited',
          value: stoppedLines.join('\n').slice(0, 1024),
          inline: false,
        });
      }

      if (containers.length === 0) {
        embed.setDescription('No containers found on this host.');
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /docker:', error);

      const isPermission = error.message?.includes('permission denied');
      const desc = isPermission
        ? 'Cannot reach the Docker daemon.\nMake sure the bot user is in the `docker` group:\n```sudo usermod -aG docker $USER```'
        : `\`\`\`${error.message}\`\`\``;

      await interaction.editReply({
        embeds: [
          baseEmbed(COLORS.error)
            .setTitle('❌  Docker Error')
            .setDescription(desc),
        ],
      });
    }
  },
};
