import { SlashCommandBuilder } from 'discord.js';
import si from 'systeminformation';
import os from 'os';
import { baseEmbed, progressBar, formatBytes, formatUptime, COLORS } from '../utils/embeds.js';

export default {
  data: new SlashCommandBuilder()
    .setName('server')
    .setDescription('📊 Display home server hardware and system statistics'),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      // Gather all metrics in parallel
      const [
        cpuLoad,
        mem,
        disk,
        cpuTemp,
        networkInterfaces,
      ] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.fsSize(),
        si.cpuTemperature(),
        si.networkInterfaces(),
      ]);

      // ── CPU ───────────────────────────────────────────────────────────────
      const cpuPercent = cpuLoad.currentLoad;

      // ── RAM ───────────────────────────────────────────────────────────────
      const ramPercent = (mem.used / mem.total) * 100;
      const ramUsed    = formatBytes(mem.used);
      const ramTotal   = formatBytes(mem.total);

      // ── Disk (first non-tmpfs mount, usually /) ───────────────────────────
      const rootDisk   = disk.find(d => d.mount === '/') ?? disk[0];
      const diskPercent = rootDisk ? rootDisk.use : 0;
      const diskUsed   = rootDisk ? formatBytes(rootDisk.used) : 'N/A';
      const diskTotal  = rootDisk ? formatBytes(rootDisk.size) : 'N/A';

      // ── Temperature ───────────────────────────────────────────────────────
      const temp = cpuTemp.main ?? cpuTemp.max ?? null;
      const tempStr = temp !== null ? `${temp.toFixed(1)} °C` : 'N/A';

      // ── Uptime ────────────────────────────────────────────────────────────
      const uptimeStr = formatUptime(os.uptime());

      // ── Local IP ──────────────────────────────────────────────────────────
      const iface = networkInterfaces.find(n => !n.internal && n.ip4 !== '');
      const localIP = iface?.ip4 ?? 'N/A';

      // ── Hostname ──────────────────────────────────────────────────────────
      const hostname = os.hostname();

      // ── Embed ─────────────────────────────────────────────────────────────
      const overallColor =
        cpuPercent >= 90 || ramPercent >= 90 || diskPercent >= 90
          ? COLORS.error
          : cpuPercent >= 70 || ramPercent >= 70
          ? COLORS.warning
          : COLORS.success;

      const embed = baseEmbed(overallColor)
        .setTitle('🖥️  Home Server Status')
        .setDescription(`**Hostname:** \`${hostname}\`  •  **IP:** \`${localIP}\``)
        .addFields(
          {
            name: '🔲 CPU Usage',
            value: progressBar(cpuPercent),
            inline: false,
          },
          {
            name: '🧠 RAM Usage',
            value: `${progressBar(ramPercent)}\n> ${ramUsed} / ${ramTotal}`,
            inline: false,
          },
          {
            name: '💾 Disk Usage  ( / )',
            value: `${progressBar(diskPercent)}\n> ${diskUsed} / ${diskTotal}`,
            inline: false,
          },
          {
            name: '🌡️ CPU Temperature',
            value: `\`${tempStr}\``,
            inline: true,
          },
          {
            name: '⏱️ Uptime',
            value: `\`${uptimeStr}\``,
            inline: true,
          },
          {
            name: '🏗️ Platform',
            value: `\`${os.type()} ${os.arch()}\``,
            inline: true,
          },
        );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /server:', error);
      await interaction.editReply({
        embeds: [
          baseEmbed(COLORS.error)
            .setTitle('❌  Failed to Fetch Server Stats')
            .setDescription(`\`\`\`${error.message}\`\`\``),
        ],
      });
    }
  },
};
