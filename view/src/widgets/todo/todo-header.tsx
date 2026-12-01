import {formatDate} from '#/lib/format';

interface TodoHeaderProps {
	openCount: number;
}

export function TodoHeader({openCount}: TodoHeaderProps) {
	return (
		<header className="mb-5 flex items-baseline justify-between gap-3">
			<h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground">
				Today
			</h1>
			<div className="flex items-baseline gap-2 text-xs text-muted-foreground tabular-nums">
				<span>{formatDate()}</span>
				<span>·</span>
				<span>{openCount} left</span>
			</div>
		</header>
	);
}
