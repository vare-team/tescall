import { messages } from '../config.js';
import saveTickets from './save-tickets.js';
import log from './log.js';
import getThread from './get-thread.js';

/**
 * @param {import('discord.js').Snowflake} userId
 * @param {string} [threadNotice]
 * @returns {Promise<void>}
 */
export default async function (userId, threadNotice) {
	const ticket = tickets.get(userId);
	if (!ticket) return;

	const thread = ticket.active ? getThread(userId).catch(console.error) : null;
	threads.delete(ticket.thread);
	tickets.delete(userId);
	saveTickets();

	const activeThread = await thread;
	if (activeThread && threadNotice) {
		await activeThread.send({ content: threadNotice, allowedMentions: { parse: [] } }).catch(console.error);
	}
	await activeThread?.setArchived(true, messages.goodbye).catch(console.error);
	log(`Тикет закрыт! @${userId}`);
}
