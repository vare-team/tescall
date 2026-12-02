/**
 * @param {import("discord.js").Snowflake} userId
 * @returns {Promise<import('discord.js').ThreadChannel | null>}
 */
export default async function (userId) {
	const threadId = tickets.get(userId)?.thread;
	if (!threadId) return null;

	/**
	 * @type {import('discord.js').TextChannel}
	 */
	const channel = await discordClient.channels.fetch(process.env.CHANNEL);

	return channel.threads.fetch(threadId);
}
