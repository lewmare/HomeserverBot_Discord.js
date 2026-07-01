import { SlashCommandBuilder } from "discord.js";
import { requireAdmin } from "../utils/permissions.js";
import { systemctl } from "../utils/systemctl.js";
import {
  successEmbed,
  errorEmbed,
  baseEmbed,
  COLORS,
} from "../utils/embeds.js";
import { status as mcStatus } from "minecraft-server-util";

export default {
  data: new SlashCommandBuilder()
    .setName("startmc")
    .setDescription("▶️ Start the Minecraft server [Admin only]"),

  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;

    await interaction.deferReply();

    let animationInterval;

    try {
      await systemctl("start", "minecraft");

      let dots = ".";

      animationInterval = setInterval(async () => {
        dots = dots.length >= 5 ? "." : `${dots}.`;

        const embed = baseEmbed()
          .setTitle(`⚪ Minecraft Server Starting ${dots}`)
          .setDescription("It may take ~30 seconds to be fully online.");
        await interaction.editReply({ embeds: [embed] });
      }, 500);

      let status;

      try {
        await new Promise((resolve, reject) => {
          const checkInterval = setInterval(async () => {
            try {
              status = await mcStatus("localhost", 25565);
              clearInterval(checkInterval);
              resolve(status);
            } catch (error) {
              // If the error is not a connection error, reject

              const serverNotReady =
                error.message.includes("ECONNREFUSED") ||
                error.message.includes("closed unexpectedly");

              if (!serverNotReady) {
                clearInterval(checkInterval);
                reject(error);
              }
            }
          }, 2000); // Check every 2 seconds
        });
      } catch (error) {
        throw new Error(
          error.message || "Minecraft server did not respond in time.",
        );
      }

      clearInterval(animationInterval);

      const embed = successEmbed(
        "Minecraft Server Started",
        `The **minecraft** service has been started successfully.\n\n**Version:** ${status.version.name}\n**Players:** ${status.players.online}/${status.players.max}\n**Latency:** ${status.roundTripLatency}ms`,
      );
      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      clearInterval(animationInterval);

      console.error("Error in /startmc:", error);
      await interaction.editReply({
        embeds: [
          errorEmbed(
            "Failed to Start Minecraft",
            `\`\`\`${error.message}\`\`\``,
          ),
        ],
      });
    }
  },
};
