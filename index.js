require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    Routes,
    REST,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    Events,
    EmbedBuilder
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// ===== Enregistrement commande =====
const commands = [
    new SlashCommandBuilder()
        .setName('addrole')
        .setDescription('Demander un rôle')
        .addRoleOption(option =>
            option.setName('role')
                .setDescription('Choisis le rôle que tu veux')
                .setRequired(true)
        )
        .toJSON()
];

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        await rest.put(
            Routes.applicationGuildCommands(
                process.env.CLIENT_ID,
                process.env.GUILD_ID
            ),
            { body: commands }
        );
        console.log("✅ Commande enregistrée !");
    } catch (err) {
        console.error(err);
    }
})();

// ===== Interactions =====
client.on(Events.InteractionCreate, async interaction => {

    if (interaction.isChatInputCommand()) {

        if (interaction.commandName === "addrole") {

            const role = interaction.options.getRole("role");

            const embed = new EmbedBuilder()
                .setTitle("📢 Nouvelle demande de rôle")
                .setColor("Orange")
                .addFields(
                    { name: "👤 Demandeur", value: `${interaction.user}`, inline: true },
                    { name: "🎭 Rôle demandé", value: `${role}`, inline: true }
                )
                .setTimestamp();

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`accept_${interaction.user.id}_${role.id}`)
                        .setLabel("✅ Accepter")
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId(`refuse_${interaction.user.id}_${role.id}`)
                        .setLabel("❌ Refuser")
                        .setStyle(ButtonStyle.Danger)
                );

            await interaction.reply({
                content: "✅ Ta demande a été envoyée aux Sheriffs !",
                ephemeral: true
            });

            await interaction.channel.send({
                content: `🚨 <@&${process.env.SHERIFF_ROLE_ID}>`,
                embeds: [embed],
                components: [buttons],
                allowedMentions: { roles: [process.env.SHERIFF_ROLE_ID] }
            });
        }
    }

    if (interaction.isButton()) {

        const [action, userId, roleId] = interaction.customId.split("_");

        if (!interaction.member.roles.cache.has(process.env.SHERIFF_ROLE_ID)) {
            return interaction.reply({
                content: "❌ Seul le rôle Sheriff peut accepter ou refuser.",
                ephemeral: true
            });
        }

        const target = await interaction.guild.members.fetch(userId);
        const role = interaction.guild.roles.cache.get(roleId);

        if (action === "accept") {

            await target.roles.add(role);

            try {
                await target.send(`✅ Ta demande pour le rôle ${role.name} a été acceptée !`);
            } catch {}

            await interaction.update({
                content: `✅ Demande acceptée par ${interaction.user}`,
                embeds: [],
                components: []
            });

        } else if (action === "refuse") {

            try {
                await target.send(`❌ Ta demande pour le rôle ${role.name} a été refusée.`);
            } catch {}

            await interaction.update({
                content: `❌ Demande refusée par ${interaction.user}`,
                embeds: [],
                components: []
            });
        }
    }
});

client.login(process.env.TOKEN);