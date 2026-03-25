const {
  Client,
  GatewayIntentBits,
  Partials,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionsBitField,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();


const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  partials: [Partials.Channel],
});

const RECRUITMENT_THREADS = {
  PVE: process.env.THREAD_PVE,
  PVP: process.env.THREAD_PVP,
  RP: process.env.THREAD_RP,
  PVX: process.env.THREAD_PVX,
};

const RECRUITMENT_LOG_CHANNEL_ID = process.env.RECRUITMENT_LOG_CHANNEL_ID;
const ADMIN_ROLE_ID = process.env.ADMIN_ROLE_ID;

const DATA_DIR = path.join(__dirname, 'data');
const RECRUITMENT_DATA_PATH = path.join(DATA_DIR, 'recruitment.json');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');

/** @type {Record<string, { lastPost: number, guildIds: string[], guildNames: string[] }>} */
let recruitmentData = {};

let recruitmentSettings = {
  cooldownHours: 24,
  duplicateWarningsBeforeDM: 1,
  allowedRoleIds: [], 
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadRecruitmentData() {
  ensureDataDir();
  if (!fs.existsSync(RECRUITMENT_DATA_PATH)) {
    recruitmentData = {};
    return;
  }
  try {
    const raw = fs.readFileSync(RECRUITMENT_DATA_PATH, 'utf8');
    const parsed = raw ? JSON.parse(raw) : {};
    recruitmentData = typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch (error) {
    console.error('Failed to load recruitment.json, starting empty:', error);
    recruitmentData = {};
  }
}

function saveRecruitmentData() {
  try {
    fs.writeFileSync(RECRUITMENT_DATA_PATH, JSON.stringify(recruitmentData, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to save recruitment.json:', error);
  }
}

function loadSettings() {
  ensureDataDir();
  if (!fs.existsSync(SETTINGS_PATH)) {
    saveSettings();
    return;
  }
  try {
    const raw = fs.readFileSync(SETTINGS_PATH, 'utf8');
    const parsed = raw ? JSON.parse(raw) : {};
    recruitmentSettings = {
      cooldownHours: parsed.cooldownHours && parsed.cooldownHours > 0 ? parsed.cooldownHours : 24,
      duplicateWarningsBeforeDM:
        parsed.duplicateWarningsBeforeDM && parsed.duplicateWarningsBeforeDM > 0
          ? parsed.duplicateWarningsBeforeDM
          : 1,
      allowedRoleIds: Array.isArray(parsed.allowedRoleIds) ? parsed.allowedRoleIds : [],
    };
  } catch (error) {
    console.error('Failed to load settings.json, using defaults:', error);
    recruitmentSettings = {
      cooldownHours: 24,
      duplicateWarningsBeforeDM: 1,
      allowedRoleIds: [],
    };
  }
}

function saveSettings() {
  try {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(recruitmentSettings, null, 2), 'utf8');
  } catch (error) {
    console.error('Failed to save settings.json:', error);
  }
}

function canUserPost(userId) {
  const userData = recruitmentData[userId];
  if (!userData) return true;
  const lastPost = userData.lastPost || 0;
  const now = Date.now();
  const hoursSinceLastPost = (now - lastPost) / (1000 * 60 * 60);
  return hoursSinceLastPost >= (recruitmentSettings.cooldownHours || 24);
}

function getTimeUntilCanPost(userId) {
  const userData = recruitmentData[userId];
  if (!userData) return 0;
  const lastPost = userData.lastPost || 0;
  const now = Date.now();
  const hoursSinceLastPost = (now - lastPost) / (1000 * 60 * 60);
  const cooldown = recruitmentSettings.cooldownHours || 24;
  if (hoursSinceLastPost >= cooldown) return 0;
  return Math.ceil((cooldown - hoursSinceLastPost) * 60 * 60 * 1000);
}

function isGuildIdPosted(guildId) {
  for (const userData of Object.values(recruitmentData)) {
    if (userData.guildIds && userData.guildIds.includes(guildId)) {
      return true;
    }
  }
  return false;
}

function isGuildNamePosted(guildName) {
  const normalizedName = guildName.toLowerCase().trim();
  for (const userData of Object.values(recruitmentData)) {
    if (userData.guildNames && userData.guildNames.includes(normalizedName)) {
      return true;
    }
  }
  return false;
}

function markUserPosted(userId, guildId, guildName) {
  if (!recruitmentData[userId]) {
    recruitmentData[userId] = { lastPost: Date.now(), guildIds: [], guildNames: [] };
  }

  recruitmentData[userId].lastPost = Date.now();

  if (!recruitmentData[userId].guildIds) {
    recruitmentData[userId].guildIds = [];
  }
  if (!recruitmentData[userId].guildNames) {
    recruitmentData[userId].guildNames = [];
  }

  if (!recruitmentData[userId].guildIds.includes(guildId)) {
    recruitmentData[userId].guildIds.push(guildId);
  }

  const normalizedName = guildName.toLowerCase().trim();
  if (!recruitmentData[userId].guildNames.includes(normalizedName)) {
    recruitmentData[userId].guildNames.push(normalizedName);
  }

  saveRecruitmentData();
}

function resetUserCooldown(userId) {
  if (recruitmentData[userId]) {
    recruitmentData[userId].lastPost = 0;
    saveRecruitmentData();
    return true;
  }
  return false;
}

function resetGuildId(guildId) {
  let found = false;
  for (const userId in recruitmentData) {
    if (recruitmentData[userId].guildIds) {
      const index = recruitmentData[userId].guildIds.indexOf(guildId);
      if (index > -1) {
        recruitmentData[userId].guildIds.splice(index, 1);
        found = true;
      }
    }
  }
  if (found) {
    saveRecruitmentData();
  }
  return found;
}

function resetGuildName(guildName) {
  const normalizedName = guildName.toLowerCase().trim();
  let found = false;
  for (const userId in recruitmentData) {
    if (recruitmentData[userId].guildNames) {
      const index = recruitmentData[userId].guildNames.indexOf(normalizedName);
      if (index > -1) {
        recruitmentData[userId].guildNames.splice(index, 1);
        found = true;
      }
    }
  }
  if (found) {
    saveRecruitmentData();
  }
  return found;
}

function getGuildInfo(guildId, guildName) {
  const normalizedName = guildName.toLowerCase().trim();
  for (const [userId, userData] of Object.entries(recruitmentData)) {
    if (userData.guildIds && userData.guildIds.includes(guildId)) {
      return { userId, type: 'id', value: guildId };
    }
    if (userData.guildNames && userData.guildNames.includes(normalizedName)) {
      return { userId, type: 'name', value: guildName };
    }
  }
  return null;
}


client.once('ready', () => {
  console.log(`Guild Recruitment Bot connecté en tant que ${client.user.tag}`);
  loadRecruitmentData();
  loadSettings();
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'guilde') {
        const sub = interaction.options.getSubcommand();

        if (sub === 'recrutement') {
          if (recruitmentSettings.allowedRoleIds.length > 0 && interaction.member) {
            const memberRoles = interaction.member.roles?.cache
              ? interaction.member.roles.cache
              : null;
            const hasAllowedRole =
              memberRoles &&
              recruitmentSettings.allowedRoleIds.some((roleId) =>
                memberRoles.has(roleId),
              );
            if (!hasAllowedRole) {
              return interaction.reply({
                content:
                  'Vous n’êtes pas autorisé à créer un post de recrutement de guilde sur ce serveur.',
                ephemeral: true,
              });
            }
          }
          const select = new StringSelectMenuBuilder()
            .setCustomId('guilde_recrutement_type')
            .setPlaceholder('Choisissez le type de guilde')
            .addOptions(
              { label: 'PVE', value: 'PVE', description: 'Guilde PVE' },
              { label: 'PVP', value: 'PVP', description: 'Guilde PVP' },
              { label: 'RP', value: 'RP', description: 'Guilde RP' },
              { label: 'PVX', value: 'PVX', description: 'Guilde PVX' },
            );

          const row = new ActionRowBuilder().addComponents(select);

          return interaction.reply({
            content: 'Sélectionnez le type de votre guilde pour créer un post de recrutement.',
            components: [row],
            ephemeral: true,
          });
        }

        if (sub === 'recrutement-reset') {
          if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
            return interaction.reply({
              content: 'Vous devez être administrateur pour utiliser cette commande.',
              ephemeral: true,
            });
          }

          const type = interaction.options.getString('type', true); 
          const id = interaction.options.getString('id', true);

          if (type === 'user') {
            const ok = resetUserCooldown(id);
            return interaction.reply({
              content: ok
                ? `Le cooldown de recrutement pour l'utilisateur \`${id}\` a été réinitialisé.`
                : `Aucune donnée de recrutement trouvée pour l'utilisateur \`${id}\`.`,
              ephemeral: true,
            });
          }

          if (type === 'guild') {
            const ok = resetGuildId(id);
            return interaction.reply({
              content: ok
                ? `La guilde avec l'ID \`${id}\` a été retirée du système de doublons.`
                : `Aucune guilde avec l'ID \`${id}\` n'était enregistrée.`,
              ephemeral: true,
            });
          }

          if (type === 'guild_name') {
            const ok = resetGuildName(id);
            return interaction.reply({
              content: ok
                ? `La guilde avec le nom \`${id}\` a été retirée du système de doublons.`
                : `Aucune guilde avec le nom \`${id}\` n'était enregistrée.`,
              ephemeral: true,
            });
          }
        }

        if (sub === 'recrutement-settings') {
          if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
            return interaction.reply({
              content: 'Vous devez être administrateur pour utiliser cette commande.',
              ephemeral: true,
            });
          }

          const settingsEmbed = {
            title: '⚙️ Paramètres du Recrutement de Guilde',
            description:
              'Ces paramètres sont visibles uniquement par vous.\nUtilisez les boutons ci-dessous pour modifier la configuration.',
            fields: [
              {
                name: '⏳ Cooldown entre posts',
                value: `${recruitmentSettings.cooldownHours} heure(s) entre chaque post par utilisateur.`,
                inline: false,
              },
              {
                name: '⚠️ Avertissements de doublons avant MP',
                value: `${recruitmentSettings.duplicateWarningsBeforeDM} tentative(s) de doublon autorisée(s) avant l’envoi d’un DM d’avertissement.`,
                inline: false,
              },
              {
                name: '🎭 Rôles autorisés à créer des posts',
                value:
                  recruitmentSettings.allowedRoleIds.length > 0
                    ? recruitmentSettings.allowedRoleIds.map((id) => `<@&${id}>`).join(', ')
                    : 'Tous les membres peuvent créer un post.',
                inline: false,
              },
            ],
            color: 0x8b5cf6,
            timestamp: new Date().toISOString(),
          };

          const cooldownButton = new ButtonBuilder()
            .setCustomId('recruitment_settings_cooldown')
            .setLabel('Modifier le cooldown')
            .setStyle(ButtonStyle.Primary);

          const warningsButton = new ButtonBuilder()
            .setCustomId('recruitment_settings_warnings')
            .setLabel('Modifier les avertissements doublons')
            .setStyle(ButtonStyle.Secondary);

          const rolesButton = new ButtonBuilder()
            .setCustomId('recruitment_settings_roles')
            .setLabel('Configurer les rôles autorisés')
            .setStyle(ButtonStyle.Secondary);

          const row = new ActionRowBuilder().addComponents(
            cooldownButton,
            warningsButton,
            rolesButton,
          );

          return interaction.reply({
            embeds: [settingsEmbed],
            components: [row],
            ephemeral: true,
          });
        }
      }
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'guilde_recrutement_type') {
      const guildType = interaction.values[0];

      const modal = new ModalBuilder()
        .setCustomId(`guilde_recrutement_modal_${guildType}`)
        .setTitle('Recrutement de guilde');

      const guildNameInput = new TextInputBuilder()
        .setCustomId('guild_name')
        .setLabel('Nom de la guilde')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100);

      const guildIdInput = new TextInputBuilder()
        .setCustomId('guild_id')
        .setLabel('ID de guilde (chiffres uniquement)')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(20);

      const descriptionInput = new TextInputBuilder()
        .setCustomId('description')
        .setLabel('Description / Infos de guilde')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(1024);

      const imageUrlInput = new TextInputBuilder()
        .setCustomId('image_url')
        .setLabel('Image (URL, optionnel)')
        .setStyle(TextInputStyle.Short)
        .setRequired(false)
        .setMaxLength(200);

      modal.addComponents(
        new ActionRowBuilder().addComponents(guildNameInput),
        new ActionRowBuilder().addComponents(guildIdInput),
        new ActionRowBuilder().addComponents(descriptionInput),
        new ActionRowBuilder().addComponents(imageUrlInput),
      );

      return interaction.showModal(modal);
    }

    if (interaction.isButton()) {
      if (
        interaction.customId.startsWith('recruitment_settings_') &&
        !interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)
      ) {
        return interaction.reply({
          content: 'Seuls les administrateurs peuvent modifier ces paramètres.',
          ephemeral: true,
        });
      }

      if (interaction.customId === 'recruitment_settings_cooldown') {
        const modal = new ModalBuilder()
          .setCustomId('recruitment_settings_cooldown_modal')
          .setTitle('Modifier le cooldown (heures)');

        const input = new TextInputBuilder()
          .setCustomId('cooldown_hours')
          .setLabel('Heures entre deux posts (min 1)')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(3)
          .setValue(String(recruitmentSettings.cooldownHours || 24));

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return interaction.showModal(modal);
      }

      if (interaction.customId === 'recruitment_settings_warnings') {
        const modal = new ModalBuilder()
          .setCustomId('recruitment_settings_warnings_modal')
          .setTitle('Avertissements doublons avant DM');

        const input = new TextInputBuilder()
          .setCustomId('warnings_count')
          .setLabel('Nombre de tentatives avant DM (min 1)')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(2)
          .setValue(String(recruitmentSettings.duplicateWarningsBeforeDM || 1));

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return interaction.showModal(modal);
      }

      if (interaction.customId === 'recruitment_settings_roles') {
        const modal = new ModalBuilder()
          .setCustomId('recruitment_settings_roles_modal')
          .setTitle('Rôles autorisés à poster');

        const input = new TextInputBuilder()
          .setCustomId('role_ids')
          .setLabel('IDs de rôles autorisés (séparés par ,)')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(false)
          .setMaxLength(1024)
          .setValue(
            recruitmentSettings.allowedRoleIds && recruitmentSettings.allowedRoleIds.length
              ? recruitmentSettings.allowedRoleIds.join(',')
              : '',
          );

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return interaction.showModal(modal);
      }
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('guilde_recrutement_modal_')) {
      const guildType = interaction.customId.replace('guilde_recrutement_modal_', '');
      const threadId = RECRUITMENT_THREADS[guildType];

      if (!threadId) {
        return interaction.reply({
          content: 'Le type de guilde sélectionné n\'est pas correctement configuré côté bot.',
          ephemeral: true,
        });
      }

      const guildName = interaction.fields.getTextInputValue('guild_name').trim();
      const guildId = interaction.fields.getTextInputValue('guild_id').trim();
      const description = interaction.fields.getTextInputValue('description').trim();
      const imageUrl = interaction.fields.getTextInputValue('image_url')?.trim() || '';

      if (!/^[0-9]+$/.test(guildId)) {
        return interaction.reply({
          content: 'L\'ID de guilde doit contenir uniquement des chiffres (ex: 10165865).',
          ephemeral: true,
        });
      }

      const userId = interaction.user.id;

      const isIdDuplicate = isGuildIdPosted(guildId);
      const isNameDuplicate = isGuildNamePosted(guildName);

      if (isIdDuplicate || isNameDuplicate) {
        if (RECRUITMENT_LOG_CHANNEL_ID) {
          const logChannel = await client.channels.fetch(RECRUITMENT_LOG_CHANNEL_ID).catch(() => null);
          if (logChannel && logChannel.isTextBased()) {
            const adminPing = ADMIN_ROLE_ID ? `<@&${ADMIN_ROLE_ID}>` : '';
            const info = getGuildInfo(guildId, guildName);
            const typeLabel = info
              ? info.type === 'id'
                ? 'ID'
                : 'nom'
              : isIdDuplicate && isNameDuplicate
                ? 'ID & nom'
                : isIdDuplicate
                  ? 'ID'
                  : 'nom';
            const duplicateValue = info ? `${info.value}` : isIdDuplicate ? guildId : guildName;

            await logChannel.send({
              content: `${adminPing}`,
              embeds: [
                {
                  title: '⚠️ Doublon de Guilde Détecté',
                  description: 'Tentative de publication d\'une guilde déjà existante.',
                  fields: [
                    {
                      name: 'Type de doublon',
                      value: typeLabel,
                      inline: true,
                    },
                    {
                      name: 'Valeur dupliquée',
                      value: duplicateValue,
                      inline: true,
                    },
                    {
                      name: 'Utilisateur tentant de publier',
                      value: `<@${userId}> (${userId})`,
                      inline: false,
                    },
                    {
                      name: 'Publication originale par',
                      value: info ? `<@${info.userId}>` : 'Inconnu (données non trouvées)',
                      inline: false,
                    },
                    {
                      name: 'Guild ID tenté',
                      value: guildId,
                      inline: true,
                    },
                    {
                      name: 'Guild Name tenté',
                      value: guildName,
                      inline: true,
                    },
                  ],
                  color: 0xff4b4b,
                  timestamp: new Date().toISOString(),
                },
              ],
            });

            const warnings = (recruitmentData[userId]?.duplicateWarnings || 0) + 1;
            if (!recruitmentData[userId]) {
              recruitmentData[userId] = { lastPost: 0, guildIds: [], guildNames: [], duplicateWarnings: warnings };
            } else {
              recruitmentData[userId].duplicateWarnings = warnings;
            }
            saveRecruitmentData();

            const threshold = recruitmentSettings.duplicateWarningsBeforeDM || 1;
            if (warnings >= threshold) {
              try {
                const user = await client.users.fetch(userId);
                await user.send(
                  '⚠️ **Avertissement système de recrutement de guilde**\n\n' +
                  'Plusieurs tentatives de doublon (même guilde) ont été détectées sur le système de recrutement. ' +
                  'Merci d\'éviter de contourner les limitations. En cas de besoin, contactez un administrateur.'
                );
              } catch {
              }
            }
          }
        }

        return interaction.reply({
          content:
            '❌ Cette guilde est déjà en recrutement (ID ou nom déjà utilisé). Merci de contacter un administrateur si vous pensez que c\'est une erreur.',
          ephemeral: true,
        });
      }

      if (!canUserPost(userId)) {
        const msLeft = getTimeUntilCanPost(userId);
        const hours = Math.ceil(msLeft / (1000 * 60 * 60));
        return interaction.reply({
          content: `⏳ Vous avez déjà créé un post de recrutement au cours des dernières 24h.\nVous pourrez recréer un post dans environ **${hours}h**.`,
          ephemeral: true,
        });
      }

      loadRecruitmentData();
      
      const finalIdCheck = isGuildIdPosted(guildId);
      const finalNameCheck = isGuildNamePosted(guildName);
      if (finalIdCheck || finalNameCheck) {
        return interaction.reply({
          content:
            '❌ Cette guilde est déjà en recrutement (ID ou nom déjà utilisé). Merci de contacter un administrateur si vous pensez que c\'est une erreur.',
          ephemeral: true,
        });
      }

      markUserPosted(userId, guildId, guildName);

      const embed = {
        title: `📣 Recrutement de guilde — ${guildName}`,
        description,
        color: 0x8b5cf6,
        fields: [
          {
            name: 'Type de guilde',
            value: guildType,
            inline: true,
          },
          {
            name: 'Guild ID',
            value: guildId,
            inline: true,
          },
          {
            name: 'Chef / Contact',
            value: `<@${userId}>`,
            inline: false,
          },
        ],
        footer: {
          text: `Recrutement créé par ${interaction.user.tag}`,
        },
        timestamp: new Date().toISOString(),
      };

      if (imageUrl) {
        embed.image = { url: imageUrl };
      }

      const threadChannel = await client.channels.fetch(threadId).catch(() => null);
      if (!threadChannel || !threadChannel.isTextBased()) {
        resetGuildId(guildId);
        resetGuildName(guildName);
        return interaction.reply({
          content: 'Impossible de trouver le fil de recrutement configuré pour ce type de guilde.',
          ephemeral: true,
        });
      }

      const message = await threadChannel.send({ embeds: [embed] });

      if (RECRUITMENT_LOG_CHANNEL_ID) {
        const logChannel = await client.channels.fetch(RECRUITMENT_LOG_CHANNEL_ID).catch(() => null);
        if (logChannel && logChannel.isTextBased()) {
          await logChannel.send({
            embeds: [
              {
                title: '✅ Nouveau post de recrutement de guilde',
                description:
                  `Utilisateur: <@${userId}> (${userId})\n` +
                  `Nom de guilde: **${guildName}**\n` +
                  `ID de guilde: **${guildId}**\n` +
                  `Type: **${guildType}**\n` +
                  `Message: [Aller au message](${message.url})`,
                color: 0x22c55e,
                timestamp: new Date().toISOString(),
              },
            ],
          });
        }
      }

      return interaction.reply({
        content: '✅ Votre post de recrutement de guilde a été créé avec succès !',
        ephemeral: true,
      });
    }

    if (interaction.isModalSubmit() && interaction.customId === 'recruitment_settings_cooldown_modal') {
      const raw = interaction.fields.getTextInputValue('cooldown_hours').trim();
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 1) {
        return interaction.reply({
          content: 'Valeur invalide. Le cooldown doit être un nombre d’heures supérieur ou égal à 1.',
          ephemeral: true,
        });
      }
      recruitmentSettings.cooldownHours = value;
      saveSettings();
      return interaction.reply({
        content: `✅ Cooldown mis à jour : **${value} heure(s)** entre chaque post par utilisateur.`,
        ephemeral: true,
      });
    }

    if (interaction.isModalSubmit() && interaction.customId === 'recruitment_settings_warnings_modal') {
      const raw = interaction.fields.getTextInputValue('warnings_count').trim();
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 1) {
        return interaction.reply({
          content:
            'Valeur invalide. Le nombre d’avertissements doit être un entier supérieur ou égal à 1.',
          ephemeral: true,
        });
      }
      recruitmentSettings.duplicateWarningsBeforeDM = value;
      saveSettings();
      return interaction.reply({
        content: `✅ Nombre d’avertissements de doublons avant DM mis à jour : **${value}**.`,
        ephemeral: true,
      });
    }

    if (interaction.isModalSubmit() && interaction.customId === 'recruitment_settings_roles_modal') {
      const raw = interaction.fields.getTextInputValue('role_ids').trim();
      if (!raw) {
        recruitmentSettings.allowedRoleIds = [];
      } else {
        const ids = raw
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^[0-9]+$/.test(s));
        recruitmentSettings.allowedRoleIds = ids;
      }
      saveSettings();
      return interaction.reply({
        content:
          recruitmentSettings.allowedRoleIds.length > 0
            ? `✅ Seuls les rôles suivants peuvent créer des posts : ${recruitmentSettings.allowedRoleIds
                .map((id) => `<@&${id}>`)
                .join(', ')}`
            : '✅ Tous les membres peuvent désormais créer des posts de recrutement.',
        ephemeral: true,
      });
    }
  } catch (error) {
    console.error('Erreur dans le bot de recrutement de guilde:', error);
    if (interaction.isRepliable()) {
      try {
        await interaction.reply({
          content: 'Une erreur s\'est produite lors du traitement de votre demande.',
          ephemeral: true,
        });
      } catch {
      }
    }
  }
});

client.login(process.env.DISCORD_TOKEN_RECRUITMENT);

