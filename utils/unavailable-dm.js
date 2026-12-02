import { ticketsErrors } from '../config.js';
import closeTickets from './close-tickets.js';
import getThread from './get-thread.js';

/**
 * @param {import('discord.js').Snowflake} userId
 * @return {Promise<void>}
 */
export default function (userId) {
	return async () => {
		const ticket = tickets.get(userId);
		if (!ticket) return;
		const thread = await getThread(userId).catch(() => {});
		await thread?.send?.(ticketsErrors.unavailableDm).catch(() => {});
		if (tickets.get(userId) === ticket) await closeTickets(ticket.thread)();
	};
}
