import { SlashCommandBuilder } from 'discord.js';
import { requireAdmin } from '../utils/permissions.js';
import { baseEmbed, successEmbed, errorEmbed, formatBytes, COLORS } from '../utils/embeds.js';
import archiver from 'archiver';
import { createWriteStream, statSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

/**
 * Zips a source directory into a destination file.
 * Returns the number of bytes written.
 */
function createZip(sourceDir, destFile) {
  return new Promise((resolve, reject) => {
    const output  = createWriteStream(destFile);
    const archive = archiver('zip', { zlib: { level: 6 } });

    output.on('close', () => resolve(archive.pointer()));
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

export default {
  data: new SlashCommandBuilder()
    .setName('backupmc')
    .setDescription('💾 Create a timestamped zip backup of the Minecraft world [Admin only]'),

  async execute(interaction) {
    if (!await requireAdmin(interaction)) return;

    await interaction.deferReply();

    const worldPath  = process.env.MC_WORLD_PATH  ?? '/home/user/minecraft/world';
    const backupPath = process.env.MC_BACKUP_PATH ?? '/home/user/backups';

    // Validate world path
    if (!existsSync(worldPath)) {
      return interaction.editReply({
        embeds: [errorEmbed(
          'World Folder Not Found',
          `The path \`${worldPath}\` does not exist.\nUpdate \`MC_WORLD_PATH\` in your \`.env\`.`,
        )],
      });
    }

    // Ensure backup directory exists
    if (!existsSync(backupPath)) {
      mkdirSync(backupPath, { recursive: true });
    }

    // Build timestamped filename
    const now      = new Date();
    const stamp    = now.toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
    const filename = `world_backup_${stamp}.zip`;
    const destFile = join(backupPath, filename);

    // Update the user while we work
    await interaction.editReply({
      embeds: [
        baseEmbed(COLORS.info)
          .setTitle('💾  Creating Backup…')
          .setDescription(`Zipping \`${worldPath}\`\nThis may take a moment…`),
      ],
    });

    try {
      const startTime = Date.now();
      const bytes     = await createZip(worldPath, destFile);
      const elapsed   = ((Date.now() - startTime) / 1000).toFixed(1);
      const size      = formatBytes(bytes);

      const embed = successEmbed(
        'Backup Complete',
        `The Minecraft world has been backed up successfully.`,
      ).addFields(
        { name: '📁 File',     value: `\`${filename}\``,  inline: false },
        { name: '📂 Location', value: `\`${backupPath}\``, inline: false },
        { name: '📦 Size',     value: `\`${size}\``,       inline: true  },
        { name: '⏱️ Duration', value: `\`${elapsed}s\``,   inline: true  },
      );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /backupmc:', error);
      await interaction.editReply({
        embeds: [errorEmbed('Backup Failed', `\`\`\`${error.message}\`\`\``)],
      });
    }
  },
};
