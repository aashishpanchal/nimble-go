import {useRef} from 'react';
import {useVirtualizer} from '@tanstack/react-virtual';
import {FileText, X} from 'lucide-react';
import type {Todo} from '#bindings/nimble/src/models';
import {formatTime} from '#/lib/format';
import {cn} from '#/lib/utils';
import {Badge} from '#/widgets/ui/badge';
import {Button} from '#/widgets/ui/button';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from '#/widgets/ui/empty';
import {TagPickerMenu} from './tag-picker-menu';
import {TodoCheckButton} from './todo-check-button';

interface TodoListProps {
	todos: Todo[];
	availableTags: string[];
	emptyCopy: string;
	onToggle: (id: string) => void;
	onToggleTag: (todo: Todo, tag: string) => void;
	onOpenManageTags: () => void;
	onOpen: (todo: Todo) => void;
	onDelete: (id: string) => void;
}

export function TodoList({
	todos,
	availableTags,
	emptyCopy,
	onToggle,
	onToggleTag,
	onOpenManageTags,
	onOpen,
	onDelete,
}: TodoListProps) {
	// 'use no memo' keeps scroll updates live; useVirtualizer returns mutable methods incompatible with auto-memoization.
	'use no memo';

	const parentRef = useRef<HTMLDivElement | null>(null);

	// oxlint-disable-next-line react/incompatible-library
	const rowVirtualizer = useVirtualizer({
		count: todos.length,
		getScrollElement: () => parentRef.current,
		estimateSize: () => 44,
		gap: 2,
		overscan: 6,
		getItemKey: index => todos[index]?.id ?? index,
	});

	if (todos.length === 0) {
		return (
			<Empty className="wails-no-drag justify-start pt-10">
				<EmptyHeader>
					<EmptyTitle>No tasks</EmptyTitle>
					<EmptyDescription>{emptyCopy}</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div
			ref={parentRef}
			className="wails-no-drag mt-1 min-h-0 flex-1 overflow-y-auto py-0.5 pr-2">
			<ul
				className="relative m-0 w-full list-none p-0"
				style={{height: `${rowVirtualizer.getTotalSize()}px`}}>
				{rowVirtualizer.getVirtualItems().map(virtualItem => {
					const todo = todos[virtualItem.index];
					if (!todo) {
						return null;
					}

					return (
						<li
							key={virtualItem.key}
							ref={rowVirtualizer.measureElement}
							data-index={virtualItem.index}
							style={{
								position: 'absolute',
								top: 0,
								left: 0,
								width: '100%',
								transform: `translateY(${virtualItem.start}px)`,
							}}
							className="todo-row-divider group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/60">
							<TodoCheckButton
								completed={todo.completed}
								title={todo.title}
								onToggle={() => onToggle(todo.id)}
							/>

							<button
								type="button"
								onClick={() => onOpen(todo)}
								className="flex min-w-0 flex-1 items-center justify-between gap-2.5 text-left">
								<span
									className={cn(
										'min-w-0 text-sm leading-snug wrap-break-word',
										todo.completed
											? 'text-muted-foreground line-through'
											: 'text-foreground',
									)}>
									{todo.title}
								</span>

								<span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
									{todo.tags?.map(tag => (
										<Badge key={tag} variant="secondary">
											#{tag}
										</Badge>
									))}
									{todo.content.trim() && (
										<Badge variant="outline">
											<FileText
												data-icon="inline-start"
												aria-hidden="true"
											/>
											<span>.md</span>
										</Badge>
									)}
									{todo.createdAt > 0 && (
										<span className="text-xs text-muted-foreground tabular-nums">
											{formatTime(todo.createdAt)}
										</span>
									)}
								</span>
							</button>

							<div className="flex shrink-0 items-center gap-0.5">
								<TagPickerMenu
									compact
									availableTags={availableTags}
									selectedTags={todo.tags ?? []}
									onToggleTag={tag => onToggleTag(todo, tag)}
									onOpenManageTags={onOpenManageTags}
								/>

								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									onClick={() => onDelete(todo.id)}
									aria-label={`Delete "${todo.title}"`}
									className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100">
									<X aria-hidden="true" />
								</Button>
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
