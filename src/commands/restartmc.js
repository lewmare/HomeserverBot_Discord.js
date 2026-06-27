import { SlashCommandBuilder } from 'discord.js';
import { requireAdmin } from '../utils/permissions.js';
import { systemctl } from '../utils/systemctl.js';
import { successEmbed, errorEmbed } from '../utils/embeds.js';

export default {
  data: new SlashCommandBuilder()
    .setName('restartmc')
    .setDescription('🔄 Restart the Minecraft server [Admin only]'),

  async execute(interaction) {
    if (!await requireAdmin(interaction)) return;

    await interaction.deferReply();

    try {
      await systemctl('restart', 'minecraft');

      const embed = successEmbed(
        'Minecraft Server Restarting',
        'The **minecraft** service has been restarted.\nUse `/minecraft` in ~30s to confirm it is back online.',
      );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /restartmc:', error);
      await interaction.editReply({
        embeds: [errorEmbed('Failed to Restart Minecraft', `\`\`\`${error.message}\`\`\``)],
      });
    }
  },
};
