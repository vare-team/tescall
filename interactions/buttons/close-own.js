import { ChannelType, ComponentType, ContainerBuilder, EmbedBuilder } from 'discord.js';
import { colors, messages } from '../../config.js';
import removeTicket from '../../utils/remove-ticket.js';
import ticketCard from '../../utils/ticket-card.js';

/**
 * @param {import('discord.js').ButtonInteraction} interaction
 * @returns {Promise<void>}
 */
export default async function (interaction) {
	const user = interaction.user;
	const [, ticketId] = interaction.customId.split(':');
	if (!ticketId || interaction.channel?.type !== ChannelType.DM || tickets.get(user.id)?.thread !== ticketId) {
		await interaction.reply({
			content: messages.ticketNotFound,
			flags: 'Ephemeral',
		});
		return;
	}

	const title = 'Тикет закрыт автором';
	const removal = removeTicket(user.id, `<@${user.id}> самостоятельно закрыл тикет.`);
	await interaction.deferUpdate();
	await removal;

	try {
		const ticketMessage = await ticketsChannel.messages.fetch(ticketId);
		await ticketMessage.edit(ticketCard(ticketMessage, { title, color: colors.grey, moderator: user }));
	} catch (error) {
		console.error(error);
	}

	const container = interaction.message.components.find(component => component.type === ComponentType.Container);
	if (container) {
		const data = container.toJSON();
		const components = data.components.filter(
			component =>
				component.type !== ComponentType.ActionRow ||
				!component.components.some(item => item.custom_id === interaction.customId)
		);
		const updated = new ContainerBuilder({ ...data, components })
			.setAccentColor(colors.grey)
			.addTextDisplayComponents(text => text.setContent(`**${title}**`));
		await interaction.editReply({
			components: interaction.message.components.map(component => (component === container ? updated : component)),
			allowedMentions: { parse: [] },
		});
		return;
	}

	await interaction.editReply({
		embeds: [...interaction.message.embeds, new EmbedBuilder().setTitle(title).setColor(colors.grey)],
		components: [],
	});
}
