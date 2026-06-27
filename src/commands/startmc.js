import { SlashCommandBuilder } from 'discord.js';
import { requireAdmin } from '../utils/permissions.js';
import { systemctl } from '../utils/systemctl.js';
import { successEmbed, errorEmbed, baseEmbed, COLORS } from '../utils/embeds.js';

export default {
  data: new SlashCommandBuilder()
    .setName('startmc')
    .setDescription('▶️ Start the Minecraft server [Admin only]'),

  async execute(interaction) {
    if (!await requireAdmin(interaction)) return;

    await interaction.deferReply();

    try {
      await systemctl('start', 'minecraft');

      const embed = successEmbed(
        'Minecraft Server Starting',
        'The **minecraft** service has been started.\nIt may take ~30 seconds to be fully online.',
      ).addFields({
        name: '💡 Tip',
        value: 'Use `/minecraft` in ~30s to confirm the server is reachable.',
        inline: false,
      });

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Error in /startmc:', error);
      await interaction.editReply({
        embeds: [errorEmbed('Failed to Start Minecraft', `\`\`\`${error.message}\`\`\``)],
      });
    }
  },
};
