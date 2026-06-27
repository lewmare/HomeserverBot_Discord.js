import { errorEmbed } from '../utils/embeds.js';

export default {
  name: 'interactionCreate',
  once: false,

  async execute(interaction, client) {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) {
      console.error(`⚠️  No command matching /${interaction.commandName}`);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`❌  Error executing /${interaction.commandName}:`, error);

      const embed = errorEmbed(
        'Command Error',
        `An unexpected error occurred.\n\`\`\`${error.message}\`\`\``,
      );

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [embed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }
  },
};
