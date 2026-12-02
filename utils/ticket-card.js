import { ComponentType, ContainerBuilder } from 'discord.js';

export const ticketTextIds = { title: 1001, assignee: 1002, closedBy: 1003 };

/**
 * @param {import('discord.js').Message} message
 * @param {{ color: number, title?: string, moderator?: import('discord.js').GuildMember | import('discord.js').User, rows?: import('discord.js').ActionRowBuilder[] }} options
 */
export default function ticketCard(message, { color, title, moderator, rows = [] }) {
	const container = message.components.find(component => component.type === ComponentType.Container);

	const data = container.toJSON();
	const assignee = data.components.find(
		component => component.type === ComponentType.TextDisplay && component.id === ticketTextIds.assignee
	);
	const assigning = moderator && !title;
	const components = data.components
		.filter(component => {
			if (component.type === ComponentType.TextDisplay && component !== assignee) {
				if (component.id === ticketTextIds.assignee || (moderator && title && component.id === ticketTextIds.closedBy))
					return false;
			}
			if (component.type !== ComponentType.ActionRow) return true;
			return !component.components.some(
				item => item.custom_id?.startsWith('GET:') || item.custom_id === 'CLOSE' || item.custom_id === 'AUTOMESSAGE'
			);
		})
		.map(component => {
			if (component === assignee) {
				return {
					...component,
					id: ticketTextIds.assignee,
					content: assigning ? `**Разбирающий тикет:** ${moderator}` : component.content,
				};
			}
			if (!title || component.type !== ComponentType.TextDisplay || component.id !== ticketTextIds.title)
				return component;
			return { ...component, content: `## ${title}` };
		});

	const updated = new ContainerBuilder({ ...data, components }).setAccentColor(color);
	if (data.id === ticketTextIds.assignee) updated.clearId();
	if (assigning && !assignee) {
		updated.addTextDisplayComponents(text =>
			text.setId(ticketTextIds.assignee).setContent(`**Разбирающий тикет:** ${moderator}`)
		);
	}
	if (moderator && title) {
		updated.addTextDisplayComponents(text => text.setId(ticketTextIds.closedBy).setContent(`**Закрыл:** ${moderator}`));
	}
	updated.addActionRowComponents(rows);
	return {
		components: message.components.map(component => (component === container ? updated : component)),
		allowedMentions: { parse: [] },
	};
}
