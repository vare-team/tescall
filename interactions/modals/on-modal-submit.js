import modalsSendHello, { welcomeCard } from './modals-send-hello.js';
import createTicket from '../../utils/create-ticket.js';
import { colors, messages, TicketTitles, TicketTopics } from '../../config.js';
import { ChannelType, EmbedBuilder } from 'discord.js';
import hasTicket from '../../utils/has-ticket.js';
import sendClosedDm from '../../utils/send-closed-dm.js';

/**
 * @param {import('discord.js').ModalMessageModalSubmitInteraction} interaction
 * @returns {Promise<void>}
 */
export default async function (interaction) {
	if (await hasTicket(interaction)) return;

	let ticketTopic;

	try {
		ticketTopic = TicketTopics[interaction.customId](interaction);
	} catch (err) {
		await interaction
			.reply({
				embeds: [new EmbedBuilder().setTitle(err).setColor(colors.red)],
				flags: interaction.channel.type !== ChannelType.DM ? 'Ephemeral' : [],
			})
			.catch(console.error);
		return;
	}

	let welcome;
	try {
		welcome = await modalsSendHello(interaction, ticketTopic);
	} catch {
		await sendClosedDm(interaction);
		return;
	}

	try {
		const ticketId = await createTicket(TicketTitles[interaction.customId], interaction.user, ticketTopic);
		const options = welcomeCard(interaction.user, ticketTopic, ticketId);
		if (interaction.channel.type === ChannelType.DM) {
			await interaction.editReply(options);
		} else {
			await welcome.edit(options);
			await interaction.reply({
				embeds: [
					new EmbedBuilder()
						.setTitle(messages.hello.replace('%NAME%', interaction.user.username))
						.setDescription(messages.ticketSent)
						.setColor(colors.blue),
				],
				flags: 'Ephemeral',
			});
		}
	} catch (error) {
		console.error(error);
		const options = {
			content: 'Не удалось обработать обращение. Проверьте статус тикета перед повторной отправкой.',
		};
		if (interaction.replied) await interaction.followUp(options);
		else await interaction.reply({ ...options, flags: 'Ephemeral' });
	}
}
