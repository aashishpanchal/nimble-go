export type Filter = 'all' | 'open' | 'done';

export type DetailTab = 'preview' | 'edit';

export const stripMdExtension = (filename: string): string =>
	filename.replace(/\.(md|markdown|txt)$/i, '').trim();

export const normalizeTag = (raw: string): string =>
	raw.trim().replace(/^#+/, '').trim().toLowerCase();

export const mergeTags = (
	existing: string[],
	incoming: string,
): string[] => {
	const parts = incoming.split(',').map(normalizeTag).filter(Boolean);
	if (parts.length === 0) {
		return existing;
	}
	const next = [...existing];
	for (const part of parts) {
		if (!next.includes(part)) {
			next.push(part);
		}
	}
	return next;
};

export const toggleTagInList = (list: string[], tag: string): string[] =>
	list.includes(tag) ? list.filter(t => t !== tag) : [...list, tag];

export const tagsEqual = (a: string[], b: string[]): boolean =>
	a.length === b.length && a.every((item, index) => item === b[index]);

export const formatTime = (timestamp: number): string => {
	if (!timestamp) {
		return '';
	}
	return new Intl.DateTimeFormat(undefined, {
		hour: 'numeric',
		minute: '2-digit',
	}).format(new Date(timestamp));
};

export const formatDate = (): string =>
	new Intl.DateTimeFormat(undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
	}).format(new Date());
