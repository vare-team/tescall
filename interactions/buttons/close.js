import { colors, messages } from '../../config.js';
import removeTicket from '../../utils/remove-ticket.js';
import sendGoodbye from '../../utils/send-goodbye.js';
import ticketCard from '../../utils/ticket-card.js';

/**
 * @param {import('discord.js').ButtonInteraction} interaction
 * @returns {Promise<void>}
 */
export default async function (interaction) {
	const user = await discordClient.users.fetch(threads.get(interaction.message.id));
	const moderator = interaction.member ?? interaction.user;
	const check = sendGoodbye(user);

	if (!check) return;
	await interaction.update(ticketCard(interaction.message, { title: messages.goodbye, color: colors.grey, moderator }));

	await removeTicket(user.id);
}
