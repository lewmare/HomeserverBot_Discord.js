import { SlashCommandBuilder } from 'discord.js';
import { requireAdmin } from '../utils/permissions.js';
import { systemctl } from '../utils/systemctl.js';
import { successEmbed, errorEmbed } from '../utils/embeds.js';

export default {
  data: new SlashCommandBuilder()
    .setName('stopmc')
    .setDescription('⏹️ Stop the Minecraft server [Admin only]'),

  async execute(interaction) {
    if (!await requireAdmin(interaction)) return;

    await interaction.deferReply();

    try {
      await systemctl('stop', 'minecraft');

      const embed = successEmbed(
        'Minecraft Server Stopped',
        'The **minecraft** service has been stopped gracefully.',
      );

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /stopmc:', error);
      await interaction.editReply({
        embeds: [errorEmbed('Failed to Stop Minecraft', `\`\`\`${error.message}\`\`\``)],
      });
    }
  },
};
