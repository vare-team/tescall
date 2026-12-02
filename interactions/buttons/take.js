import { ButtonStyle, EmbedBuilder, ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder } from 'discord.js';
import { colors, messages, replies } from '../../config.js';
import log from '../../utils/log.js';
import saveTickets from '../../utils/save-tickets.js';
import unavailableDm from '../../utils/unavailable-dm.js';
import ticketCard from '../../utils/ticket-card.js';

/**
 * @param {import('discord.js').ButtonInteraction} interaction
 * @returns {Promise<void>}
 */
export default async function (interaction) {
	const [, userId] = interaction.customId.split(':');
	const moderator = interaction.member ?? interaction.user;
	const ticket = tickets.get(userId);
	if (ticket?.thread !== interaction.message.id) {
		await interaction.reply({ content: messages.ticketClosed.replace('%USER%', `#${userId}`), flags: 'Ephemeral' });
		return;
	}

	await interaction.update(
		ticketCard(interaction.message, {
			color: colors.green,
			moderator,
			rows: [
				new ActionRowBuilder().setComponents(
					new StringSelectMenuBuilder()
						.setCustomId('AUTOMESSAGE')
						.addOptions(replies)
						.setPlaceholder(messages.quickReply)
				),
				new ActionRowBuilder().setComponents(
					new ButtonBuilder().setCustomId('CLOSE').setLabel('Закрыть тикет').setStyle(ButtonStyle.Success)
				),
			],
		})
	);

	const user = await discordClient.users.fetch(userId);
	if (tickets.get(userId) !== ticket) return;
	const thread = await interaction.message.startThread({ name: user.discriminator === '0' ? user.username : user.tag });
	if (tickets.get(userId) !== ticket) {
		await thread.setArchived(true).catch(console.error);
		return;
	}

	threads.set(thread.id.toString(), userId);
	ticket.thread = thread.id;
	ticket.guild = thread.guildId;
	ticket.active = true;
	saveTickets();

	await user
		.send({
			embeds: [
				new EmbedBuilder()
					.setTitle(messages.stuffJoined)
					.setDescription(messages.chatEnabled)
					.setColor(colors.green)
					.setFooter({ iconURL: moderator.displayAvatarURL(), text: moderator.displayName }),
			],
		})
		.catch(unavailableDm(userId));

	log(`Тикет был открыт! @${userId}`);
}
