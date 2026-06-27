import { SlashCommandBuilder } from 'discord.js';
import { status as mcStatus } from 'minecraft-server-util';
import Docker from 'dockerode';
import fetch from 'node-fetch';
import { isServiceActive } from '../utils/systemctl.js';
import { baseEmbed, COLORS } from '../utils/embeds.js';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

/**
 * Check an HTTP endpoint: resolves to { ok, statusCode, latency }.
 */
async function checkHttp(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { timeout: 5000, redirect: 'follow' });
    return { ok: res.ok, statusCode: res.status, latency: Date.now() - start };
  } catch {
    return { ok: false, statusCode: null, latency: null };
  }
}

/**
 * Check Minecraft via the query protocol.
 */
async function checkMinecraft() {
  const host = process.env.MC_HOST ?? 'localhost';
  const port = parseInt(process.env.MC_PORT ?? '25565', 10);
  try {
    await mcStatus(host, port, { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Check Docker daemon.
 */
async function checkDocker() {
  try {
    await docker.ping();
    return true;
  } catch {
    return false;
  }
}

function statusField(name, emoji, isUp, detail = '') {
  const badge = isUp ? '🟢 Online' : '🔴 Offline';
  return {
    name: `${emoji}  ${name}`,
    value: detail ? `${badge} — ${detail}` : badge,
    inline: false,
  };
}

export default {
  data: new SlashCommandBuilder()
    .setName('services')
    .setDescription('🔍 Check the status of all home server services'),

  async execute(interaction) {
    await interaction.deferReply();

    const giteaUrl     = process.env.GITEA_URL     ?? 'http://localhost:3000';
    const portfolioUrl = process.env.PORTFOLIO_URL ?? 'http://localhost:80';

    // Run all checks concurrently
    const [mcUp, dockerUp, giteaRes, portfolioRes, mcServiceUp] = await Promise.all([
      checkMinecraft(),
      checkDocker(),
      checkHttp(giteaUrl),
      checkHttp(portfolioUrl),
      isServiceActive('minecraft'),
    ]);

    const allUp = mcUp && dockerUp && giteaRes.ok && portfolioRes.ok;

    const embed = baseEmbed(allUp ? COLORS.success : COLORS.warning)
      .setTitle('🔍  Service Status Overview')
      .setDescription(allUp ? '✅ All services operational.' : '⚠️  One or more services need attention.')
      .addFields(
        statusField(
          'Minecraft Server',
          '⛏️',
          mcUp,
          mcServiceUp ? 'systemd service active' : 'systemd service inactive',
        ),
        statusField(
          'Docker Daemon',
          '🐳',
          dockerUp,
        ),
        statusField(
          'Gitea',
          '🐙',
          giteaRes.ok,
          giteaRes.statusCode
            ? `HTTP ${giteaRes.statusCode}  •  ${giteaRes.latency}ms`
            : 'Unreachable',
        ),
        statusField(
          'Portfolio Website',
          '🌐',
          portfolioRes.ok,
          portfolioRes.statusCode
            ? `HTTP ${portfolioRes.statusCode}  •  ${portfolioRes.latency}ms`
            : 'Unreachable',
        ),
      );

    await interaction.editReply({ embeds: [embed] });
  },
};
