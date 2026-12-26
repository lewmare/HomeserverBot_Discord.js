import { SlashCommandBuilder } from "discord.js";
import { requireAdmin } from "../utils/permissions.js";
import {
  baseEmbed,
  successEmbed,
  errorEmbed,
  COLORS,
} from "../utils/embeds.js";

import { spawn } from "child_process";

const frames = ["░░░░░░░░", "█░░░░░░░", "██░░░░░░", "███░░░░░", "████░░░░", "█████░░░", "██████░░", "███████░", "████████"];

export default {
  data: new SlashCommandBuilder()
    .setName("backupmc")
    .setDescription(
      "💾 Create a timestamped backup of the Minecraft world [Admin only]",
    )
    .addStringOption((option) =>
      option
        .setName("backup-name")
        .setDescription(
          "Optional: Provide a custom name for the backup (default: timestamped name)",
        )             
        .setRequired(false),
    ),

  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;

    await interaction.deferReply();

    let animationInterval;
    let frameIndex = 0;
    let isCompressing = false;
    let dots = ".";

    const startReadingAnimation = () => {
      clearInterval(animationInterval);
      animationInterval = setInterval(async () => {
        dots = dots.length >= 3 ? "." : `${dots}.`;

        const embed = baseEmbed(COLORS.warning)
          .setTitle("📂 Reading world data")
          .setDescription(`Please wait while we read the world data${dots}`);

        await interaction.editReply({ embeds: [embed] });
      }, 500);
    };

    const startCompressingAnimation = () => {
      clearInterval(animationInterval);
      isCompressing = true;
      frameIndex = 0;

      animationInterval = setInterval(async () => {
        frameIndex = (frameIndex + 1) % frames.length;

        const embed = baseEmbed(COLORS.warning)
          .setTitle("💾 Compressing backup")
          .setDescription("Be patient while we compress the backup")
          .setFields(
            {
              name: "Progress",
              value: frames[frameIndex],
              inline: true,
            },
            {
              name: "💡 Tip",
              value: "This may take a few minutes depending on the world size.",
              inline: false,
            },
          );

        await interaction.editReply({ embeds: [embed] });
      }, 500);
    };

    try {
      const backup = spawn("sudo", ["/usr/local/bin/backup_minecraft.sh", interaction.options.getString("backup-name") || ""]);

      startReadingAnimation();

      backup.stderr.on("data", (data) => {
        const progressMessage = data.toString().trim();
        if (!progressMessage) return;

        console.log(progressMessage);

        if (!isCompressing && progressMessage.includes("100%")) {
          startCompressingAnimation();
        }
      });

      backup.on("error", async (error) => {
        clearInterval(animationInterval);

        console.error(error);
        const embed = errorEmbed(
          "Backup failed",
          `An error occurred while starting the backup: ${error.message}`,
        );

        await interaction.editReply({ embeds: [embed] });
      });

      backup.on("close", async (code) => {
        clearInterval(animationInterval);

        if (code === 0) {
          const embed = successEmbed(
            "Backup completed",
            "The Minecraft world has been successfully backed up.",
          );

          await interaction.editReply({ embeds: [embed] });
        } else {
          const embed = errorEmbed(
            "Backup failed",
            `The backup process exited with code ${code}.`,
          );

          await interaction.editReply({ embeds: [embed] });
        }
      });
    } catch (error) {
      console.error(error);

      const embed = errorEmbed(
        "Backup failed",
        `An error occurred while creating the backup: ${error.message}`,
      );

      await interaction.editReply({ embeds: [embed] });
    }
  },
};
