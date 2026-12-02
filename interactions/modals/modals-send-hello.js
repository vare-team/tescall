import { ButtonBuilder, ButtonStyle, ChannelType, ContainerBuilder } from 'discord.js';
import { colors, messages } from '../../config.js';

/**
 * @param {import('discord.js').User} user
 * @param {string} ticketTopic
 * @param {import('discord.js').Snowflake} [ticketId]
 */
export function welcomeCard(user, ticketTopic, ticketId) {
	const title = messages.hello.replace('%NAME%', user.username);
	const container = new ContainerBuilder()
		.setAccentColor(colors.blue)
		.addTextDisplayComponents(text => text.setContent(`## ${title}\n${messages.helloDescription}`))
		.addSeparatorComponents(separator => separator.setDivider(true))
		.addTextDisplayComponents(text => text.setContent(`**Ваше обращение**\n${ticketTopic}`));

	if (ticketId) {
		container.addActionRowComponents(row =>
			row.addComponents(
				new ButtonBuilder().setCustomId(`CLOSE_OWN:${ticketId}`).setLabel('Закрыть тикет').setStyle(ButtonStyle.Danger)
			)
		);
	}

	return { components: [container], allowedMentions: { parse: [] } };
}

/**
 * @param {import('discord.js').ModalSubmitInteraction} interaction
 * @param {String} ticketTopic
 * @returns {Promise<import('discord.js').InteractionResponse | import('discord.js').Message>}
 */
export default async function (interaction, ticketTopic) {
	const options = {
		...welcomeCard(interaction.user, ticketTopic),
		flags: 'IsComponentsV2',
		allowedMentions: { parse: [] },
	};
	return interaction.channel.type === ChannelType.DM
		? await interaction.reply(options)
		: await interaction.user.send(options);
}
