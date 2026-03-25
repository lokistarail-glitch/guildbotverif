require('dotenv').config();

const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const { CLIENT_ID_RECRUITMENT, GUILD_ID_RECRUITMENT, DISCORD_TOKEN_RECRUITMENT } = process.env;

if (!CLIENT_ID_RECRUITMENT || !DISCORD_TOKEN_RECRUITMENT || !GUILD_ID_RECRUITMENT) {
  console.error('Missing CLIENT_ID_RECRUITMENT, DISCORD_TOKEN_RECRUITMENT or GUILD_ID_RECRUITMENT in environment.');
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName('guilde')
    .setDescription('Commandes liées aux guildes.')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('recrutement')
        .setDescription('Créer un post de recrutement de guilde.')
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('recrutement-reset')
        .setDescription('Réinitialiser les restrictions de recrutement (Staff uniquement).')
        .addStringOption((option) =>
          option
            .setName('type')
            .setDescription('Type de reset.')
            .setRequired(true)
            .addChoices(
              { name: 'Utilisateur (reset 24h)', value: 'user' },
              { name: 'Guild ID (retirer du système)', value: 'guild' },
              { name: 'Nom de guilde (retirer du système)', value: 'guild_name' },
            )
        )
        .addStringOption((option) =>
          option
            .setName('id')
            .setDescription('ID utilisateur ou Guild ID selon le type.')
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('recrutement-settings')
        .setDescription('Ouvrir les paramètres du système de recrutement (Admins uniquement).')
    ),
];

const commandsJSON = commands.map((command) => command.toJSON());

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN_RECRUITMENT);

async function main() {
  try {
    console.log(`Deploying recruitment commands to guild: ${GUILD_ID_RECRUITMENT}`);
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID_RECRUITMENT, GUILD_ID_RECRUITMENT), {
      body: commandsJSON,
    });
    console.log('Successfully registered recruitment commands.');
  } catch (error) {
    console.error('Failed to register recruitment commands:', error);
  }
}

main();

