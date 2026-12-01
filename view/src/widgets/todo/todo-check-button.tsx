import {Check} from 'lucide-react';
import {cn} from '#/lib/utils';

interface TodoCheckButtonProps {
	completed: boolean;
	title: string;
	onToggle: () => void;
}

export function TodoCheckButton({
	completed,
	title,
	onToggle,
}: TodoCheckButtonProps) {
	return (
		<button
			type="button"
			onClick={onToggle}
			aria-label={
				completed ? `Mark "${title}" open` : `Mark "${title}" done`
			}
			className={cn(
				'inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-[border-color,background-color,transform] duration-150 active:scale-90',
				completed
					? 'border-primary bg-primary text-primary-foreground'
					: 'border-input bg-transparent text-primary-foreground hover:border-primary',
			)}>
			{completed && (
				<Check className="size-3" strokeWidth={3} aria-hidden="true" />
			)}
		</button>
	);
}
