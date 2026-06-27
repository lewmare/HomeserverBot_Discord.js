import { EmbedBuilder } from 'discord.js';

export const COLORS = {
  success: 0x57f287,   // Green
  error:   0xed4245,   // Red
  warning: 0xfee75c,   // Yellow
  info:    0x5865f2,   // Blurple
  primary: 0x2f3136,   // Dark
  online:  0x57f287,
  offline: 0xed4245,
};

/**
 * Returns a base embed pre-filled with footer and timestamp.
 */
export function baseEmbed(color = COLORS.info) {
  return new EmbedBuilder()
    .setColor(color)
    .setTimestamp()
    .setFooter({ text: '🏠 Home Server Assistant' });
}

/**
 * Quick success embed.
 */
export function successEmbed(title, description) {
  return baseEmbed(COLORS.success)
    .setTitle(`✅  ${title}`)
    .setDescription(description);
}

/**
 * Quick error embed.
 */
export function errorEmbed(title, description) {
  return baseEmbed(COLORS.error)
    .setTitle(`❌  ${title}`)
    .setDescription(description);
}

/**
 * Quick warning embed.
 */
export function warningEmbed(title, description) {
  return baseEmbed(COLORS.warning)
    .setTitle(`⚠️  ${title}`)
    .setDescription(description);
}

/**
 * Format bytes into a human-readable string.
 */
export function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format seconds into d h m s string.
 */
export function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s || !parts.length) parts.push(`${s}s`);
  return parts.join(' ');
}

/**
 * Build a simple progress bar string.
 */
export function progressBar(percent, length = 10) {
  const filled = Math.round((percent / 100) * length);
  const empty  = length - filled;
  const bar    = '█'.repeat(filled) + '░'.repeat(empty);
  const color  = percent >= 90 ? '🔴' : percent >= 70 ? '🟡' : '🟢';
  return `${color} \`${bar}\` ${percent.toFixed(1)}%`;
}
