import { EmbedBuilder, MessageReferenceType } from 'discord.js';
import { colors, messages } from '../config.js';
import log from './log.js';
import getMember from './get-member.js';
import saveTickets from './save-tickets.js';
import forwardedMessage from './forwarded-message.js';
import splitMessage from './split-message.js';

const pending = new Map();

/**
 * @param {import('discord.js').Message} message
 * @param {'send' | 'edit' | 'delete'} action
 * @return {Promise<void>}
 */
async function relay(message, action) {
	if (action === 'delete' && !tickets.get(message.author.id)?.messageLinks[message.id]) return;

	const client = message.client;
	const user = (await getMember(message.author.id)) ?? message.author;
	if (!tickets.has(user.id)) {
		const commands = await client.application.commands.fetch();
		const general = commands.find(x => x.name === 'general_request');
		const recheck = commands.find(x => x.name === 'bot_recheck');

		await message.channel
			.send({
				embeds: [
					new EmbedBuilder()
						.setTitle(messages.noTickets)
						.setDescription(
							messages.noTicketsDescription
								.replace('%GENERAL_NAME%', general.name)
								.replace('%GENERAL_ID%', general?.id ?? 0)
								.replace('%RECHECK_NAME%', recheck.name)
								.replace('%RECHECK_ID%', recheck?.id ?? 0)
						)
						.setColor(colors.red),
				],
			})
			.catch(console.error);
		return;
	}

	const ticket = tickets.get(user.id);

	if (!ticket.active) {
		await message.channel
			.send({ embeds: [new EmbedBuilder().setTitle(messages.waiting).setColor(colors.red)] })
			.catch(console.error);

		log(`Сообщение было получено, но тикет не принят! @${user.id}`);
		return;
	}

	if (!ticket.thread) return;

	const forwarded = forwardedMessage(message);
	const content = forwarded?.content ?? message.content;
	const parts = splitMessage(content);
	const files = forwarded?.files ?? message.attachments.map(attachment => attachment.url);
	const opt = {
		username: user.displayName,
		avatarURL: user.displayAvatarURL(),
		threadId: ticket.thread,

		...(forwarded && { allowedMentions: { parse: [] } }),
	};

	const embeds = [
		...(message.stickers.size
			? [{ description: `Отправил стикер «${message.stickers.first().name}»\n`, color: colors.blue }]
			: []),
	];

	if (forwarded) embeds.push(forwarded.embed);
	const previousId = ticket.messageLinks[message.id];
	if (action === 'delete') {
		await discordWebhook.editMessage(previousId, {
			threadId: ticket.thread,
			embeds: [...embeds, { description: 'Сообщение было удалено', color: colors.red }],
		});
		return;
	}

	if (action === 'edit' && previousId)
		embeds.push({
			description: `Предыдущее сообщение:
https://discord.com/channels/${ticket.guild}/${ticket.thread}/${ticket.messageLinks[message.id]}`,
			color: colors.yellow,
		});
	const referenceId = message.reference?.messageId;
	const replyId =
		!forwarded && referenceId && message.reference.type !== MessageReferenceType.Forward
			? ticket.messageLinks[referenceId] ??
			  Object.keys(ticket.messageLinks).find(
					key => ticket.messageLinks[key] === referenceId || ticket.messageParts?.[key]?.includes(referenceId)
			  )
			: undefined;
	if (replyId)
		embeds.push({
			description: `Ответ на сообщение: https://discord.com/channels/${ticket.guild}/${ticket.thread}/${replyId}`,
			color: colors.blue,
		});
	if (!parts.length && !files.length && !embeds.length) return;

	const sentIds = [];
	const count = Math.max(parts.length, 1);
	try {
		for (let index = 0; index < count; index++) {
			if (tickets.get(user.id) !== ticket) return;
			const sent = await discordWebhook.send({
				...opt,
				content: parts[index],
				...(index === count - 1 && files.length && { files }),
				...(index === 0 && embeds.length && { embeds }),
			});
			sentIds.push(sent.id);
		}
	} finally {
		if (sentIds.length && tickets.get(user.id) === ticket) {
			ticket.messageLinks[message.id] = sentIds[0];
			if (sentIds.length > 1) {
				ticket.messageParts ??= {};
				ticket.messageParts[message.id] = sentIds.slice(1);
			} else if (ticket.messageParts) {
				delete ticket.messageParts[message.id];
			}
			saveTickets();
		}
	}
	log(`Сообщение было получено и переслано! @${user.id}`);
}

/**
 * @param {import('discord.js').Message} message
 * @param {'send' | 'edit' | 'delete'} action
 */
export default async function directMessages(message, action = 'send') {
	const userId = message.author.id;
	const previous = pending.get(userId) ?? Promise.resolve();
	const current = previous.then(() => relay(message, action)).catch(console.error);
	pending.set(userId, current);
	try {
		await current;
	} finally {
		if (pending.get(userId) === current) pending.delete(userId);
	}
}
