import {useActionState, useState, useTransition} from 'react';
import {useFormStatus} from 'react-dom';
import {Check, Pencil, Plus, Tag, Trash2, X} from 'lucide-react';
import {Badge} from '#/widgets/ui/badge';
import {Button} from '#/widgets/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '#/widgets/ui/dialog';
import {Input} from '#/widgets/ui/input';
import {ScrollArea} from '#/widgets/ui/scroll-area';

interface TagManagerDialogProps {
	open: boolean;
	tags: string[];
	onOpenChange: (open: boolean) => void;
	onCreateTag: (name: string) => Promise<void>;
	onRenameTag: (oldName: string, newName: string) => Promise<void>;
	onDeleteTag: (name: string) => Promise<void>;
}

function AddTagSubmitButton({hasInput}: {hasInput: boolean}) {
	const {pending} = useFormStatus();

	return (
		<Button type="submit" disabled={!hasInput || pending}>
			<Plus data-icon="inline-start" aria-hidden="true" />
			<span>{pending ? 'Adding...' : 'Add'}</span>
		</Button>
	);
}

async function runTagTask(
	task: () => Promise<void>,
): Promise<string | null> {
	try {
		await task();
		return null;
	} catch (err) {
		return err instanceof Error ? err.message : String(err);
	}
}

export function TagManagerDialog({
	open,
	tags,
	onOpenChange,
	onCreateTag,
	onRenameTag,
	onDeleteTag,
}: TagManagerDialogProps) {
	const [newTag, setNewTag] = useState('');
	const [editingTag, setEditingTag] = useState<string | null>(null);
	const [editValue, setEditValue] = useState('');
	const [mutationError, setMutationError] = useState<string | null>(null);
	const [isMutating, startTransition] = useTransition();

	const [createState, createAction] = useActionState<
		{error: string | null},
		FormData
	>(
		async (_prev, formData) => {
			const name = String(formData.get('tag') ?? '').trim();
			if (!name) {
				return {error: null};
			}
			setMutationError(null);
			const err = await runTagTask(() => onCreateTag(name));
			if (!err) {
				setNewTag('');
			}
			return {error: err};
		},
		{error: null},
	);

	const handleSaveRename = (oldName: string) => {
		const trimmed = editValue.trim();
		if (!trimmed) {
			setMutationError('Tag name cannot be empty.');
			return;
		}
		startTransition(async () => {
			const err = await runTagTask(() => onRenameTag(oldName, trimmed));
			startTransition(() => {
				if (err) {
					setMutationError(err);
					return;
				}
				setEditingTag(null);
				setEditValue('');
				setMutationError(null);
			});
		});
	};

	const handleDelete = (name: string) => {
		startTransition(async () => {
			const err = await runTagTask(() => onDeleteTag(name));
			startTransition(() => {
				if (err) {
					setMutationError(err);
					return;
				}
				setEditingTag(prev => (prev === name ? null : prev));
				setMutationError(null);
			});
		});
	};

	const activeError = mutationError ?? createState.error;

	return (
		<Dialog
			open={open}
			onOpenChange={nextOpen => {
				if (!nextOpen) {
					setEditingTag(null);
					setMutationError(null);
				}
				onOpenChange(nextOpen);
			}}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Manage Tags</DialogTitle>
					<DialogDescription>
						Create, rename, or delete tags used across your tasks.
					</DialogDescription>
				</DialogHeader>

				<form action={createAction} className="flex items-center gap-2">
					<div className="relative flex flex-1 items-center">
						<Tag
							className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							type="text"
							name="tag"
							value={newTag}
							onChange={e => setNewTag(e.target.value)}
							placeholder="New tag name..."
							aria-label="New tag name"
							autoComplete="off"
							className="pl-8"
						/>
					</div>
					<AddTagSubmitButton hasInput={Boolean(newTag.trim())} />
				</form>

				{activeError && (
					<p className="text-xs text-destructive" role="alert">
						{activeError}
					</p>
				)}

				<ScrollArea className="max-h-60">
					{tags.length === 0 ? (
						<p className="py-6 text-center text-sm text-muted-foreground">
							No tags yet. Create one above.
						</p>
					) : (
						<ul className="m-0 flex list-none flex-col gap-1 p-0 pr-2">
							{tags.map(tag => {
								const isEditing = editingTag === tag;
								return (
									<li
										key={tag}
										className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50">
										{isEditing ? (
											<div className="flex flex-1 items-center gap-1.5">
												<Input
													type="text"
													value={editValue}
													autoFocus
													disabled={isMutating}
													onChange={e => setEditValue(e.target.value)}
													onKeyDown={e => {
														if (e.key === 'Enter') {
															e.preventDefault();
															handleSaveRename(tag);
														} else if (e.key === 'Escape') {
															setEditingTag(null);
														}
													}}
													className="h-7 flex-1 text-xs"
												/>
												<Button
													type="button"
													variant="ghost"
													size="icon-xs"
													disabled={isMutating}
													onClick={() => handleSaveRename(tag)}
													aria-label={`Save tag ${tag}`}>
													<Check aria-hidden="true" />
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="icon-xs"
													disabled={isMutating}
													onClick={() => setEditingTag(null)}
													aria-label="Cancel rename">
													<X aria-hidden="true" />
												</Button>
											</div>
										) : (
											<>
												<Badge variant="secondary">#{tag}</Badge>
												<div className="flex items-center gap-1">
													<Button
														type="button"
														variant="ghost"
														size="icon-xs"
														disabled={isMutating}
														onClick={() => {
															setEditingTag(tag);
															setEditValue(tag);
															setMutationError(null);
														}}
														aria-label={`Rename tag ${tag}`}>
														<Pencil aria-hidden="true" />
													</Button>
													<Button
														type="button"
														variant="ghost"
														size="icon-xs"
														disabled={isMutating}
														onClick={() => handleDelete(tag)}
														aria-label={`Delete tag ${tag}`}
														className="text-muted-foreground hover:text-destructive">
														<Trash2 aria-hidden="true" />
													</Button>
												</div>
											</>
										)}
									</li>
								);
							})}
						</ul>
					)}
				</ScrollArea>
			</DialogContent>
		</Dialog>
	);
}
