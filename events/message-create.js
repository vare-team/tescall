import log from '../utils/log.js';
import directMessages from '../utils/direct-messages.js';
import unavailableDm from '../utils/unavailable-dm.js';
import { ChannelType } from 'discord.js';
import getMember from '../utils/get-member.js';
import saveTickets from '../utils/save-tickets.js';

/**
 * @param {import('discord.js').Message} message
 * @return {Promise<void>}
 */
export default async function (message) {
	if (message.author.bot) return;

	if (message.channel.type === ChannelType.DM) {
		await directMessages(message);
		return;
	}

	const id = message.channel.id;
	if (message.channel.type === ChannelType.PublicThread && threads.has(id)) {
		const userId = threads.get(id);
		const ticket = tickets.get(userId);
		const moderator = (await getMember(message.author.id)) ?? message.author;
		const user = await discordClient.users.fetch(userId);
		if (!ticket || tickets.get(userId) !== ticket) return;
		const opt = {
			...(message.content.length && { content: `**${moderator.displayName}**:\n${message.content}` }),
			...(message.attachments.size && { files: message.attachments.map(a => a.url) }),
			...(message.reference && {
				allowedMentions: { repliedUser: false },
				reply: {
					messageReference: message.mentions.repliedUser.bot
						? Object.keys(ticket.messageLinks).find(key => ticket.messageLinks[key] === message.reference?.messageId)
						: ticket.messageLinks[message.reference?.messageId],
				},
			}),
		};

		const sendedMsg = await user.send(opt).catch(unavailableDm(user.id));
		if (!sendedMsg || tickets.get(userId) !== ticket) return;
		ticket.messageLinks[message.id] = sendedMsg.id;
		saveTickets();
		log(`Сообщение было получено и переслано! @${message.author.id}`);
	}
}
