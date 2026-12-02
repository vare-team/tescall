import { RESTJSONErrorCodes } from 'discord.js';
import getMember from './get-member.js';
import log from './log.js';
import saveTickets from './save-tickets.js';
import unavailableDm from './unavailable-dm.js';
import splitMessage from './split-message.js';

const pending = new Map();

/**
 * @param {import('discord.js').Message} message
 * @param {'send' | 'edit' | 'delete'} action
 */
async function relay(message, action) {
	const userId = threads.get(message.channel.id);
	const ticket = tickets.get(userId);
	if (!ticket) return;

	const firstId = ticket.messageLinks[message.id];
	if (action !== 'send' && !firstId) return;
	if (action === 'send' && firstId) return;

	const ids = firstId ? [firstId, ...(ticket.messageParts?.[message.id] ?? [])] : [];
	const initialCount = ids.length;
	try {
		const user = await discordClient.users.fetch(userId);
		if (tickets.get(userId) !== ticket) return;

		if (action === 'delete') {
			const dm = await user.createDM();
			while (ids.length) {
				await dm.messages.delete(ids.at(-1)).catch(error => {
					if (error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
				});
				ids.pop();
			}
			log(`Сообщение было удалено и переслано! @${message.author.id}`);
			return;
		}

		const moderator = (await getMember(message.author.id)) ?? message.author;
		const parts = message.content.trim() ? splitMessage(`**${moderator.displayName}**:\n${message.content}`) : [];
		const files = message.attachments.map(attachment => attachment.url);
		if (!parts.length && !files.length) return;

		const referenceId = message.reference?.messageId;
		const replyId = referenceId
			? ticket.messageLinks[referenceId] ??
			  Object.keys(ticket.messageLinks).find(
					key => ticket.messageLinks[key] === referenceId || ticket.messageParts?.[key]?.includes(referenceId)
			  )
			: undefined;
		const dm = action === 'edit' ? await user.createDM() : null;
		const count = Math.max(parts.length, 1);
		const earlierPartsWithFiles = [];
		for (let index = 0; index < count; index++) {
			if (tickets.get(userId) !== ticket) return;
			const content = parts[index];
			const isLast = index === count - 1;
			if (ids[index]) {
				const edited = await dm.messages.edit(ids[index], {
					content: content ?? null,
					...(isLast && { attachments: [], files }),
				});
				if (!isLast && edited.attachments.size) earlierPartsWithFiles.push(edited.id);
			} else {
				const sent = await user.send({
					content,
					...(isLast && files.length && { files }),
					...(index === 0 &&
						replyId && {
							allowedMentions: { repliedUser: false },
							reply: { messageReference: replyId, failIfNotExists: false },
						}),
				});
				ids.push(sent.id);
			}
		}
		for (const id of earlierPartsWithFiles) {
			await dm.messages.edit(id, { attachments: [] });
		}
		while (ids.length > count) {
			await dm.messages.delete(ids.at(-1)).catch(error => {
				if (error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
			});
			ids.pop();
		}
		log(
			`Сообщение было ${action === 'edit' ? 'отредактировано и переслано' : 'получено и переслано'}! @${
				message.author.id
			}`
		);
	} catch (error) {
		if (error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser && tickets.get(userId) === ticket) {
			await unavailableDm(userId)();
		} else {
			console.error(error);
		}
	} finally {
		if (tickets.get(userId) === ticket && ids.length !== initialCount) {
			if (ids.length) ticket.messageLinks[message.id] = ids[0];
			else delete ticket.messageLinks[message.id];

			if (ids.length > 1) {
				ticket.messageParts ??= {};
				ticket.messageParts[message.id] = ids.slice(1);
			} else if (ticket.messageParts) {
				delete ticket.messageParts[message.id];
			}
			saveTickets();
		}
	}
}

/** @param {import('discord.js').Message} message */
export default async function relayModeratorMessage(message, action = 'send') {
	const threadId = message.channel.id;
	const previous = pending.get(threadId) ?? Promise.resolve();
	const current = previous.catch(console.error).then(() => relay(message, action));
	pending.set(threadId, current);
	try {
		await current;
	} finally {
		if (pending.get(threadId) === current) pending.delete(threadId);
	}
}
