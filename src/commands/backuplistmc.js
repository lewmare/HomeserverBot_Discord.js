import { SlashCommandBuilder } from "discord.js";
import { requireAdmin } from "../utils/permissions.js";
import { baseEmbed, COLORS } from "../utils/embeds.js";
import { spawn } from "child_process";

export default {
  data: new SlashCommandBuilder()
    .setName("backuplistmc")
    .setDescription(
      "📂 List all available Minecraft world backups [Admin only]",
    ),

  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;

    await interaction.deferReply();

    try {
      const listBackups = await spawn("sudo", ["backuplist.sh"]);

      let output = "";
      listBackups.stdout.on("data", (data) => {
        output += data.toString();
      });

      listBackups.stderr.on("data", (data) => {
        console.error(`stderr: ${data}`);
      });

      listBackups.on("close", async (code) => {
        if (code !== 0) {
          console.error(`backuplist.sh exited with code ${code}`);
          await interaction.editReply({
            embeds: [
              baseEmbed(COLORS.error)
                .setTitle("Failed to List Backups")
                .setDescription(
                  `The backup listing script exited with code ${code}.`,
                ),
            ],
          });
          return;
        }

        const backups = output.trim().split("\n").filter((line) => line);

        const embed = baseEmbed(COLORS.info)
          .setTitle("📂 Available Minecraft Backups")
          .setDescription(
            backups.length > 0
              ? backups.map((backup) => `• \`${backup}\``).join("\n")
              : "No backups found.",
          );

        await interaction.editReply({ embeds: [embed] });
      });

    } catch (error) {
      console.error("Error in /backuplistmc:", error);
      await interaction.editReply({
        embeds: [
          baseEmbed(COLORS.error)
            .setTitle("Failed to List Backups")
            .setDescription(`\`\`\`${error.message}\`\`\``),
        ],
      });
    }
  },
};
