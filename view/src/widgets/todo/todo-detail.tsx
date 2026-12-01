import {useRef, useState, useTransition} from 'react';
import type {ChangeEvent} from 'react';
import MarkdownPreview from '@uiw/react-markdown-preview';
import {ArrowLeft, Eye, Pencil, Upload} from 'lucide-react';
import {Browser} from '@wailsio/runtime';
import type {Todo} from '#bindings/nimble/src/models';
import {stripMdExtension, tagsEqual, toggleTagInList} from '#/lib/format';
import type {DetailTab} from '#/lib/format';
import {cn} from '#/lib/utils';
import {Badge} from '#/widgets/ui/badge';
import {Button} from '#/widgets/ui/button';
import {ButtonGroup} from '#/widgets/ui/button-group';
import {Input} from '#/widgets/ui/input';
import {ScrollArea} from '#/widgets/ui/scroll-area';
import {Separator} from '#/widgets/ui/separator';
import {Tabs, TabsList, TabsTrigger} from '#/widgets/ui/tabs';
import {Textarea} from '#/widgets/ui/textarea';
import {TagPickerMenu} from './tag-picker-menu';
import {TodoCheckButton} from './todo-check-button';

interface TodoDetailProps {
	todo: Todo;
	availableTags: string[];
	error: string | null;
	onClearError: () => void;
	onError: (message: string) => void;
	onBack: () => void;
	onToggle: () => void;
	onUpdate: (
		id: string,
		title: string,
		content: string,
		tags: string[],
	) => Promise<Todo | null>;
	onOpenManageTags: () => void;
}

interface DetailDraft {
	title?: string;
	content?: string;
	tags?: string[];
}

async function readMarkdownFile(
	file: File,
): Promise<{ok: true; text: string} | {ok: false; error: string}> {
	try {
		return {ok: true, text: await file.text()};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
}

export function TodoDetail({
	todo,
	availableTags,
	error,
	onClearError,
	onError,
	onBack,
	onToggle,
	onUpdate,
	onOpenManageTags,
}: TodoDetailProps) {
	const [tab, setTab] = useState<DetailTab>(
		todo.content.trim() ? 'preview' : 'edit',
	);
	const [draft, setDraft] = useState<DetailDraft>({});
	const [isSaving, startSaving] = useTransition();
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const editTitle = draft.title ?? todo.title;
	const editContent = draft.content ?? todo.content;
	const editTags = (draft.tags ?? todo.tags ?? []).filter(tag =>
		availableTags.includes(tag),
	);

	const isDirty =
		editTitle !== todo.title ||
		editContent !== todo.content ||
		!tagsEqual(editTags, todo.tags ?? []);

	const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file) {
			return;
		}

		const result = await readMarkdownFile(file);
		if (!result.ok) {
			onError(result.error);
			return;
		}

		setDraft(prev => ({
			...prev,
			content: result.text,
			title:
				prev.title?.trim() || todo.title.trim()
					? prev.title
					: stripMdExtension(file.name) || 'Untitled note',
		}));
		setTab('edit');
		onClearError();
	};

	const handleCancel = () => {
		setDraft({});
		setTab('preview');
		onClearError();
	};

	const handleApply = () => {
		const title = editTitle.trim();
		if (!title) {
			onError('Title cannot be empty.');
			return;
		}

		startSaving(async () => {
			const updated = await onUpdate(
				todo.id,
				title,
				editContent,
				editTags,
			);
			if (!updated) {
				return;
			}
			startSaving(() => {
				setDraft({});
				setTab('preview');
			});
		});
	};

	return (
		<>
			<div className="wails-no-drag mb-4 flex items-center justify-between gap-3">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={onBack}
					className="text-muted-foreground hover:text-foreground">
					<ArrowLeft data-icon="inline-start" aria-hidden="true" />
					<span>Tasks</span>
				</Button>

				<div className="flex items-center gap-2">
					<ButtonGroup>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => fileInputRef.current?.click()}>
							<Upload data-icon="inline-start" aria-hidden="true" />
							<span>Load .md</span>
						</Button>

						<TagPickerMenu
							availableTags={availableTags}
							selectedTags={editTags}
							onToggleTag={tag =>
								setDraft(prev => ({
									...prev,
									tags: toggleTagInList(editTags, tag),
								}))
							}
							onOpenManageTags={onOpenManageTags}
							buttonSize="sm"
						/>
					</ButtonGroup>

					<input
						ref={fileInputRef}
						type="file"
						accept=".md,.markdown,.txt"
						onChange={handleFileSelect}
						className="pointer-events-none absolute size-px overflow-hidden opacity-0"
					/>

					<Tabs
						value={tab}
						onValueChange={value => setTab(value as DetailTab)}>
						<TabsList>
							<TabsTrigger value="preview">
								<Eye data-icon="inline-start" aria-hidden="true" />
								<span>Preview</span>
							</TabsTrigger>
							<TabsTrigger value="edit">
								<Pencil data-icon="inline-start" aria-hidden="true" />
								<span>Edit</span>
							</TabsTrigger>
						</TabsList>
					</Tabs>
				</div>
			</div>

			<div className="wails-no-drag flex flex-col gap-2 pb-3">
				<div className="flex items-center gap-3">
					<TodoCheckButton
						completed={todo.completed}
						title={todo.title}
						onToggle={onToggle}
					/>

					{tab === 'edit' ? (
						<Input
							type="text"
							value={editTitle}
							onChange={e =>
								setDraft(prev => ({...prev, title: e.target.value}))
							}
							placeholder="Task title"
							aria-label="Task title"
							className="h-9 border-transparent bg-transparent px-1 text-lg font-semibold tracking-tight focus-visible:border-input"
						/>
					) : (
						<h1
							className={cn(
								'm-0 min-w-0 flex-1 text-lg font-semibold tracking-tight',
								todo.completed && 'text-muted-foreground line-through',
							)}>
							{editTitle || todo.title}
						</h1>
					)}
				</div>

				{editTags.length > 0 && (
					<div className="flex flex-wrap items-center gap-1.5 pl-7">
						{editTags.map(tag => (
							<Badge key={tag} variant="secondary">
								#{tag}
							</Badge>
						))}
					</div>
				)}
			</div>

			<Separator className="mb-3" />

			{error && (
				<p className="mb-2 text-xs text-destructive" role="alert">
					{error}
				</p>
			)}

			<div className="wails-no-drag flex min-h-0 flex-1 flex-col gap-3">
				{tab === 'edit' ? (
					<Textarea
						value={editContent}
						onChange={e =>
							setDraft(prev => ({...prev, content: e.target.value}))
						}
						placeholder="Write Markdown notes for this task..."
						spellCheck={false}
						className="field-sizing-fixed min-h-0 flex-1 resize-none p-4 font-mono text-[13.5px] leading-relaxed"
					/>
				) : (
					<ScrollArea className="min-h-0 flex-1">
						<div className="md-preview pr-3 pb-4">
							{editContent.trim() ? (
								<MarkdownPreview
									source={editContent}
									wrapperElement={{'data-color-mode': 'dark'}}
									style={{
										backgroundColor: 'transparent',
										color: 'var(--foreground)',
										fontSize: '14px',
									}}
									components={{
										a: ({href, children}) => (
											<a
												href={href}
												onClick={e => {
													if (!href) {
														return;
													}
													e.preventDefault();
													Browser.OpenURL(href).catch(console.error);
												}}>
												{children}
											</a>
										),
									}}
								/>
							) : (
								<p className="py-8 text-sm text-muted-foreground">
									No Markdown content yet. Switch to Edit or load a .md
									file.
								</p>
							)}
						</div>
					</ScrollArea>
				)}

				{(tab === 'edit' || isDirty) && (
					<div className="flex items-center justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={isSaving}
							onClick={handleCancel}>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={isSaving}
							onClick={handleApply}>
							{isSaving ? 'Applying...' : 'Apply'}
						</Button>
					</div>
				)}
			</div>
		</>
	);
}
