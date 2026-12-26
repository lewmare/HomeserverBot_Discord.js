import { spawn } from "child_process";
import { SlashCommandBuilder } from "discord.js";
import { baseEmbed, COLORS, errorEmbed } from "../utils/embeds.js";
import { requireAdmin } from "../utils/permissions.js";

const frames = [
    "░░░░░░░░",
    "█░░░░░░░",
    "██░░░░░░",
    "███░░░░░",
    "████░░░░",
    "█████░░░",
    "██████░░",
    "███████░",
    "████████",
];

export default {
    data: new SlashCommandBuilder()
        .setName("changeiconmc")
        .setDescription("⬆️ Change minecraft server icon [Admin only]")
        .addAttachmentOption(option =>
            option.setName("icon_file").setDescription("uploud your icon file").setRequired(true),
        ),

    async execute(interaction) {
        if (!(await requireAdmin(interaction))) return;

        await interaction.deferReply();

        const Uplouded_Icon = interaction.options.getAttachment("icon_file");

        if (!Uplouded_Icon) {
            const embed = errorEmbed("Failed to get attachment", "Try again later");

            return interaction.editReply({ embeds: [embed] });
        }

        if (!Uplouded_Icon.contentType || !Uplouded_Icon.contentType.startsWith("image/")) {
            return interaction.editReply({
                embeds: [errorEmbed("Wrong file format! only **image**", "exmaple : **PNG, JPG**")],
                ephemeral: true,
            });
        }

        const img_width = Uplouded_Icon.width;
        const img_height = Uplouded_Icon.height;

        console.log(`width = ${img_width} \nheight = ${img_height}`);

        if (img_height !== img_width) {
            return interaction.editReply({
                embeds: [errorEmbed("The image must be square!", "example :  **(200x200, 500x500, etc)**")],
                ephemeral: true,
            });
        }

        const fileUrl = Uplouded_Icon.url; // The CDN download link
        const fileName = Uplouded_Icon.name; // The original file name
        const fileSize = Uplouded_Icon.size; // Size in bytes

        console.log(fileUrl);

        const embed = baseEmbed(COLORS.info)
            .setTitle(`⬆️ You uploaded **${fileName}**`)
            .setDescription(`Size : **${(fileSize / 1024).toFixed(2)} KB** \n Link : **${fileUrl}**`);

        await interaction.editReply({ embeds: [embed] });

        //server logic under maintenance

        let output;

        try {
            const changeiconmc = await spawn("sudo", ["changeicon_minecraft.sh", fileUrl]);

            changeiconmc.stdout.on("data", data => {
                console.log(`stdout: ${data}`);
                output = data.toString().trim();
            });

            changeiconmc.stderr.on("data", data => {
                console.log(`stderr: ${data}`);
            });

            changeiconmc.on("close", async code => {
                if (code !== 0) {
                    console.error(`changeicon_minecraft.sh exited with code ${code}`);
                    await interaction.editReply({
                        embeds: [
                            baseEmbed(COLORS.error)
                                .setTitle("Failed to change server-icon")
                                .setDescription(output || "Unknown error occurred."),
                        ],
                    });
                    return;
                }

                const embed = baseEmbed(COLORS.success).setTitle("🖼️ Icon changed succesfully").setImage(fileUrl);

                await interaction.editReply({ embeds: [embed] });
            });
        } catch (error) {
            console.error("Error in /changeiconmc:", error);
            await interaction.editReply({
                embeds: [
                    baseEmbed(COLORS.error)
                        .setTitle("Failed to change server-icon")
                        .setDescription(`\`\`\`${error.message}\`\`\``),
                ],
            });
        }
    },
};
