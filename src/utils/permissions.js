import { PermissionFlagsBits } from 'discord.js';
import { errorEmbed } from './embeds.js';

/**
 * Checks whether the interaction member has Administrator permissions.
 * Replies with an error embed and returns false if not.
 */
export async function requireAdmin(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      embeds: [errorEmbed(
        'Permission Denied',
        'You need **Administrator** permissions to use this command.',
      )],
      ephemeral: true,
    });
    return false;
  }
  return true;
}
