import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import { status } from 'minecraft-server-util';
import { systemctl, isServiceActive } from "../utils/systemctl.js";
import { requireAdmin } from "../utils/permissions.js";
import {
  successEmbed,
  errorEmbed,
  baseEmbed,
  COLORS,
} from "../utils/embeds.js";


export async function getMinecraftStatus() {
  const running = await isServiceActive("minecraft");

  if (!running) {
    return {
      online: false,
      message: "⚠️ Service is not running",
    };
  }

  try {
    const result = await status('localhost', 25565);
    
    return {
      online: true,
      players: result.players.online,
      maxPlayers: result.players.max,
      version: result.version.name,
      latency: result.roundTripLatency,
    };
  } catch (error) {
    console.error(error);

    return {
      online: false,
      message: "⏳ Minecraft server is starting or not responding yet. Please wait a few seconds and try again.",
    };
  }
}

export default {
  data: new SlashCommandBuilder()
    .setName("statusmc")
    .setDescription("Check Minecraft server status"),

  async execute(interaction) {
    if (!(await requireAdmin(interaction))) return;
    await interaction.deferReply();

    const mc = await getMinecraftStatus();

    if (!mc.online) {
      const embed = new EmbedBuilder()
        .setTitle("Minecraft Status")
        .setColor(0xed4245)
        .addFields(
          { name: "Status", value: "🔴 Offline", inline: true },
          { name: "Message", value: mc.message, inline: false }
        )
        .setTimestamp();

      return await interaction.editReply({
        embeds: [embed],
      });
    }

    const embed = new EmbedBuilder()
      .setTitle("Minecraft Status")
      .setColor(0x57f287)
      .addFields(
        { name: "Status", value: "🟢 Online", inline: true },
        {
          name: "Players",
          value: `${mc.players}/${mc.maxPlayers}`,
          inline: true,
        },
        { name: "Version", value: mc.version, inline: true },
        { name: "Ping", value: `${mc.latency} ms`, inline: true },
      )
      .setTimestamp();

    return await interaction.editReply({
      embeds: [embed],
    });
  },
};
2
