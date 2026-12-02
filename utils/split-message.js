const messageLimit = 2000;

/** @param {string} content */
export default function splitMessage(content) {
	const parts = [];
	let remaining = content.trimEnd();
	while (remaining.length > messageLimit) {
		const lastNewline = remaining.lastIndexOf('\n', messageLimit - 1);
		const lastSpace = remaining.lastIndexOf(' ', messageLimit - 1);
		const boundary = lastNewline >= messageLimit / 2 ? lastNewline : lastSpace;
		let end = boundary >= messageLimit / 2 ? boundary + 1 : messageLimit;
		if (/^[\uDC00-\uDFFF]$/.test(remaining[end])) end--;
		const part = remaining.slice(0, end);
		if (part.trim()) parts.push(part);
		remaining = remaining.slice(end);
	}
	if (remaining.length) parts.push(remaining);
	return parts;
}
