import { ButtonBuilder, ButtonStyle, ContainerBuilder, MediaGalleryItemBuilder } from 'discord.js';
import { colors, TicketTitles } from '../config.js';
import saveTickets from './save-tickets.js';
import log from './log.js';
import { ticketTextIds } from './ticket-card.js';

/**
 * @param {String} title
 * @param {import('discord.js').User} user
 * @param {String} content
 * @param {import('discord.js').Message['attachments']} attachments
 * @returns {Promise<import('discord.js').Snowflake>}
 */
export default async function (title = TicketTitles.DEFAULT, user, content, attachments = {}) {
	const member = await mainGuild.members.fetch(user.id);
	const role = boosterRole ? member.roles.resolve(boosterRole.id) : null;
	const container = new ContainerBuilder()
		.setAccentColor(boosterRole && role ? colors.yellow : colors.red)
		.addTextDisplayComponents(textDisplay => textDisplay.setContent(`## ${title}`).setId(ticketTextIds.title))
		.addSeparatorComponents(separator => separator.setDivider(true))
		.addTextDisplayComponents(textDisplay => textDisplay.setContent(`**Пользователь:** ${user}`))
		.addTextDisplayComponents(textDisplay =>
			textDisplay.setContent('**Разбирающий тикет:** не назначен').setId(ticketTextIds.assignee)
		)
		.addTextDisplayComponents(textDisplay => textDisplay.setContent(`## Содержание:\n${content}`));
	if (attachments.size) {
		container.addMediaGalleryComponents(gallery =>
			gallery.addItems(
				attachments.map(attachment => {
					const item = new MediaGalleryItemBuilder().setURL(attachment.url).setSpoiler(attachment.spoiler);
					if (attachment.description) item.setDescription(attachment.description);
					return item;
				})
			)
		);
	}
	container.addActionRowComponents(row =>
		row.addComponents(
			new ButtonBuilder().setCustomId(`GET:${user.id}`).setLabel('Взять тикет').setStyle(ButtonStyle.Primary)
		)
	);
	const sendedMsg = await ticketsChannel.send({
		components: [container],
		flags: 'IsComponentsV2',
		allowedMentions: { parse: [] },
	});

	threads.set(sendedMsg.id, user.id);
	tickets.set(user.id, { active: false, thread: sendedMsg.id, guild: null, messageLinks: {} });
	saveTickets();
	log(`Новый тикет создан! @${user.id}`);
	return sendedMsg.id;
}
