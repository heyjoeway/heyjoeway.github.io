import YAML from 'yaml';

export function formatDate(rawDateStr: string | undefined) {
	if (!rawDateStr) return "";

	const date = new Date(rawDateStr);

	const monthNames = [
		"Jan", "Feb", "Mar", "Apr", "May", "Jun",
		"Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
	];
	return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatDateTime(rawDateStr: string | undefined) {
	if (!rawDateStr) return "";

	const dateStr = formatDate(rawDateStr);

	const timeStr = new Date(rawDateStr).toLocaleTimeString('en-US', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: true
	});

	return `${dateStr} at ${timeStr}`;
}

// https://stackoverflow.com/a/45205645
export function styleObjToStr(obj: Record<string, any>) {
	return Object.entries(obj).map(([k, v]) => `${k}:${v}`).join(';')
}

export function splitext(path: string) {
	const lastDot = path.lastIndexOf(".");
	return [
		path.slice(0, lastDot),
		path.slice(lastDot)
	];
}

export function arrMax<T>(arr: Array<T> | undefined) {
	if (!arr) return undefined;
	if (arr.length === 0) return undefined;
	return arr.reduce((a, b) => a > b ? a : b);
}

export function arrMin<T>(arr: Array<T> | undefined) {
	if (!arr) return undefined;
	if (arr.length === 0) return undefined;
	return arr.reduce((a, b) => a < b ? a : b);
}

export function humanReadableSize(bytes: number): string {
	const units = ["B", "KB", "MB", "GB", "TB", "okay you can stop testing this now"];
	for (let unit of units) {
		if (bytes < 1024) return `${bytes.toFixed(1)} ${unit}`;
		bytes /= 1024;
	}
	return `${bytes.toFixed(1)} ${units[units.length - 1]}`;
}

export function extractFrontmatter(mdStr: string): [Record<string, any>, string] {
	const frontmatterRegex = /^(?:---\n)?([\s\S]*?)\n---\n/;
	const match = frontmatterRegex.exec(mdStr);
	if (!match) return [{}, mdStr];

	const frontmatterStr = match[1];
	const content = mdStr.slice(match[0].length);

	const frontmatter = YAML.parse(frontmatterStr);
	return [frontmatter, content];
}

export function addFrontmatter(mdStr: string, fm: Record<string, any>): string {
	const frontmatterStr = YAML.stringify(fm);
	return `---\n${frontmatterStr}---\n${mdStr}`;
}

export function editFrontmatter(mdStr: string, fm: Record<string, any>): string {
	const [oldFm, content] = extractFrontmatter(mdStr);
	const newFm = { ...oldFm, ...fm };
	return addFrontmatter(content, newFm);
}
// Plain-text excerpt of some HTML, e.g. for titles of untitled posts
export function htmlExcerpt(html: string, maxLength = 60): string {
    const entities: Record<string, string> = {
        amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " "
    };
    const text = html
        // Block-level boundaries become spaces; inline tags (e.g. highlighted
        // code spans) are dropped so they don't split words
        .replace(/<(br|hr|\/?(p|div|li|ul|ol|pre|h[1-6]|blockquote|tr|td|th))\b[^>]*>/gi, " ")
        .replace(/<[^>]*>/g, "")
        .replace(/&(#?\w+);/g, (match, name) => entities[name] ?? match)
        .replace(/\s+/g, " ")
        .trim();
    if (text.length <= maxLength) return text;
    // Cut at a word boundary where possible
    const cut = text.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut) + "…";
}
