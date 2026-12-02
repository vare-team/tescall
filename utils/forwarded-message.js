import { ComponentType } from 'discord.js';
import { colors } from '../config.js';

/** @param {import('discord.js').Component[]} components */
function displayText(components) {
	return components.flatMap(component => {
		if (component.type === ComponentType.TextDisplay) return [component.content];
		if (component.type === ComponentType.Container || component.type === ComponentType.Section) {
			return displayText(component.components);
		}
		return [];
	});
}

/** @param {import('discord.js').Message} message */
export default function forwardedMessage(message) {
	if (!message.messageSnapshots.size) return;

	const parts = [];
	const files = message.attachments.map(attachment => attachment.url);
	for (const snapshot of message.messageSnapshots.values()) {
		if (snapshot.content) parts.push(snapshot.content);
		for (const embed of snapshot.embeds) {
			parts.push(embed.title, embed.description, ...embed.fields.map(field => `${field.name}\n${field.value}`));
			parts.push(embed.image?.url ?? embed.url);
		}
		parts.push(...displayText(snapshot.components));
		for (const sticker of snapshot.stickers.values()) parts.push(`Стикер «${sticker.name}»`);
		files.push(...snapshot.attachments.map(attachment => attachment.url));
	}

	const text = [message.content, ...parts].filter(Boolean).join('\n\n');
	let content = [text, ...files.slice(10)].filter(Boolean).join('\n\n');
	const embed = { description: 'Пересланное сообщение', color: colors.blue };
	if (content.length > 2000) {
		const fullText = [text, ...files.slice(9)].filter(Boolean).join('\n\n');
		files.splice(9, files.length, { attachment: Buffer.from(fullText), name: 'forwarded-message.txt' });
		content = message.content.length <= 2000 ? message.content : '';
		embed.description = 'Полный текст пересланного сообщения в файле `forwarded-message.txt`.';
	}

	return {
		content,
		embed,
		files: files.slice(0, 10),
	};
}
