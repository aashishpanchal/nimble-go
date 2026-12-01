import type {ChangeEvent, RefObject} from 'react';
import {useFormStatus} from 'react-dom';
import {FileText, Plus, X} from 'lucide-react';
import {Badge} from '#/widgets/ui/badge';
import {Button} from '#/widgets/ui/button';
import {ButtonGroup} from '#/widgets/ui/button-group';
import {Input} from '#/widgets/ui/input';
import {TagPickerMenu} from './tag-picker-menu';

interface TodoComposerProps {
	draftTitle: string;
	draftTags: string[];
	availableTags: string[];
	attachedFileName: string | null;
	inputRef: RefObject<HTMLInputElement | null>;
	fileInputRef: RefObject<HTMLInputElement | null>;
	onTitleChange: (value: string) => void;
	onToggleDraftTag: (tag: string) => void;
	onOpenManageTags: () => void;
	onFileSelect: (e: ChangeEvent<HTMLInputElement>) => void;
	onClearFile: () => void;
	onAdd: () => Promise<void> | void;
}

function ComposerSubmitButton({canSubmit}: {canSubmit: boolean}) {
	const {pending} = useFormStatus();

	return (
		<Button type="submit" size="lg" disabled={!canSubmit || pending}>
			{pending ? 'Adding...' : 'Add'}
		</Button>
	);
}

export function TodoComposer({
	draftTitle,
	draftTags,
	availableTags,
	attachedFileName,
	inputRef,
	fileInputRef,
	onTitleChange,
	onToggleDraftTag,
	onOpenManageTags,
	onFileSelect,
	onClearFile,
	onAdd,
}: TodoComposerProps) {
	const canSubmit = Boolean(draftTitle.trim() || attachedFileName);

	return (
		<div className="wails-no-drag flex flex-col gap-2">
			<form action={onAdd} className="flex items-center gap-2">
				<div className="relative flex flex-1 items-center">
					<Plus
						className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						ref={inputRef}
						type="text"
						name="title"
						value={draftTitle}
						onChange={e => onTitleChange(e.target.value)}
						placeholder="Write a task or attach a .md file..."
						aria-label="Write a task"
						autoComplete="off"
						className="h-9 pl-8"
					/>
				</div>

				<ButtonGroup>
					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => fileInputRef.current?.click()}
						title="Attach a .md file">
						<FileText data-icon="inline-start" aria-hidden="true" />
						<span>.md</span>
					</Button>

					<TagPickerMenu
						availableTags={availableTags}
						selectedTags={draftTags}
						onToggleTag={onToggleDraftTag}
						onOpenManageTags={onOpenManageTags}
						buttonSize="lg"
					/>

					<ComposerSubmitButton canSubmit={canSubmit} />
				</ButtonGroup>

				<input
					ref={fileInputRef}
					type="file"
					accept=".md,.markdown,.txt"
					onChange={onFileSelect}
					className="pointer-events-none absolute size-px overflow-hidden opacity-0"
				/>
			</form>

			{(attachedFileName || draftTags.length > 0) && (
				<div className="flex flex-wrap items-center gap-1.5">
					{attachedFileName && (
						<Badge variant="secondary" className="gap-1.5 py-1">
							<FileText data-icon="inline-start" aria-hidden="true" />
							<span>{attachedFileName}</span>
							<button
								type="button"
								onClick={onClearFile}
								aria-label="Remove attached .md file"
								className="inline-flex items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-destructive">
								<X className="size-3" aria-hidden="true" />
							</button>
						</Badge>
					)}

					{draftTags.map(tag => (
						<Badge key={tag} variant="outline" className="gap-1 pr-1">
							<span>#{tag}</span>
							<button
								type="button"
								onClick={() => onToggleDraftTag(tag)}
								aria-label={`Remove tag ${tag}`}
								className="inline-flex items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-destructive">
								<X className="size-3" aria-hidden="true" />
							</button>
						</Badge>
					))}
				</div>
			)}
		</div>
	);
}
