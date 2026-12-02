import directMessages from '../utils/direct-messages.js';
import { ChannelType } from 'discord.js';
import relayModeratorMessage from '../utils/relay-moderator-message.js';

/**
 * @param {import('discord.js').Message} oldMessage
 * @param {import('discord.js').Message} message
 * @return {Promise<void>}
 */
export default async function (oldMessage, message) {
	if (message.author.bot) return;

	if (message.channel.type === ChannelType.DM) {
		await directMessages(message, 'edit');
		return;
	}

	if (message.channel.type === ChannelType.PublicThread && threads.has(message.channel.id)) {
		await relayModeratorMessage(message, 'edit');
	}
}
