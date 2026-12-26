import { SlashCommandBuilder } from "discord.js";
import { requireAdmin } from "../utils/permissions.js";
import { baseEmbed, COLORS } from "../utils/embeds.js";
import { spawn } from "child_process";

const frames = ["░░░░░░░░", "█░░░░░░░", "██░░░░░░", "███░░░░░", "████░░░░", "█████░░░", "██████░░", "███████░", "████████"];

export default {
  data: new SlashCommandBuilder()
    .setName("restoremc")
    .setDescription("♻️ Restore a Minecraft world backup [Admin only]")
    .addStringOption(
      (option) =>
        option
          .setName("backup-world")
          .setDescription("use slash /backuplistmc to see available backups")
          .setRequired(true),
    ),

  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;

    await interaction.deferReply();

    const backupName = interaction.options.getString("backup-world");

    let animationInterval;
    let frameIndex = 0;
    let output;

    try {
      const restoreBackup = await spawn("sudo", [
        "restore_minecraft.sh",
        backupName,
      ]);

      animationInterval = setInterval(async () => {
        const frame = frames[(frameIndex += 1) % frames.length];

        const embed = baseEmbed(COLORS.warning)
          .setTitle("♻️ Restoring Minecraft Backup")
          .setDescription(
            `Restoring the backup: \`${backupName}\`. This may take a few minutes.\n\n${frame}`,
          );

        await interaction.editReply({ embeds: [embed] });
      }, 500);

      restoreBackup.stdout.on("data", (data) => {
        console.log(`stdout: ${data}`);
        output = data.toString().trim();
      });

      restoreBackup.stderr.on("data", (data) => {
        console.log(`stderr: ${data}`);
      });

      restoreBackup.on("close", async (code) => {
        clearInterval(animationInterval);

        if (code !== 0) {
          console.error(`restore_minecraft.sh exited with code ${code}`);
          await interaction.editReply({
            embeds: [
              baseEmbed(COLORS.error)
                .setTitle("Failed to Restore Backup")
                .setDescription(output || "Unknown error occurred."),
            ],
          });
          return;
        }                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     

        const embed = baseEmbed(COLORS.success)
          .setTitle("♻️ Minecraft Backup Restored")
          .setDescription(
            `Successfully restored the backup: \`${backupName}\``,
          );

        await interaction.editReply({ embeds: [embed] });
      });
    } catch (error) {
      console.error("Error in /restoremc:", error);
      await interaction.editReply({
        embeds: [
          baseEmbed(COLORS.error)
            .setTitle("Failed to Restore Backup")
            .setDescription(`\`\`\`${error.message}\`\`\``),
        ],
      });
    }
  },
};
