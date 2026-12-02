import removeTicket from '../utils/remove-ticket.js';
import sendGoodbye from '../utils/send-goodbye.js';
import { ChannelType } from 'discord.js';
import directMessages from '../utils/direct-messages.js';
import relayModeratorMessage from '../utils/relay-moderator-message.js';
/**
 *
 * @param {import('discord.js').Message} message
 * @returns {Promise<void>}
 */
export default async function (message) {
	if (message.author.bot && !threads.has(message.channel.id)) return;

	if (message.channel.type === ChannelType.DM) {
		await directMessages(message, 'delete');
		return;
	}

	if (message.channel.type === ChannelType.PublicThread && threads.has(message.channel.id)) {
		await relayModeratorMessage(message, 'delete');
		return;
	}

	if (message.channel.id === process.env.CHANNEL && threads.has(message.id)) {
		const userId = threads.get(message.id);
		const user = await discordClient.users.fetch(userId);

		const check = await sendGoodbye(user);
		if (!check) return;

		await removeTicket(userId);
	}
}
