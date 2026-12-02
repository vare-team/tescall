import { colors, messages } from '../../config.js';
import { ActionRowBuilder, ButtonBuilder, ContainerBuilder, ButtonStyle } from 'discord.js';

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 * @returns {Promise<void>}
 */
export default async function (interaction) {
	const buttons = [
		new ActionRowBuilder().setComponents([
			new ButtonBuilder().setCustomId('DEFAULT').setEmoji('💬').setLabel('Вопрос').setStyle(ButtonStyle.Secondary),
			new ButtonBuilder().setCustomId('GENERAL').setEmoji('✉️').setLabel('Помощь').setStyle(ButtonStyle.Secondary),
			new ButtonBuilder()
				.setCustomId('RECHECK')
				.setEmoji('🔩')
				.setLabel('Перепроверка')
				.setStyle(ButtonStyle.Secondary),
		]),
	];
	const container = new ContainerBuilder()
		.setAccentColor(colors.blue)
		.addTextDisplayComponents(textDisplay =>
			textDisplay.setContent(
				`## ${interaction.options.getString('title')}\n\n${interaction.options.getString('description')}`
			)
		)
		.addActionRowComponents(buttons);
	if (interaction.channel?.isSendable()) {
		await interaction.channel.send({ components: [container], flags: 'IsComponentsV2' });
		await interaction.reply({ content: messages.initWelcomeSent, flags: 'Ephemeral' });
	} else {
		await interaction.reply({ content: messages.initWelcomeError, flags: 'Ephemeral' });
	}
}
