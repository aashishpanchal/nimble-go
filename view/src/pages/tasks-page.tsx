import {useRef, useState} from 'react';
import type {ChangeEvent} from 'react';
import {useLocation} from 'wouter';
import type {Todo} from '#bindings/nimble/src/models';
import {useTodoWorkspace} from '#/hooks/use-todos';
import {stripMdExtension, toggleTagInList} from '#/lib/format';
import type {Filter} from '#/lib/format';
import {TodoComposer} from '#/widgets/todo/todo-composer';
import {TodoHeader} from '#/widgets/todo/todo-header';
import {TodoList} from '#/widgets/todo/todo-list';
import {TodoToolbar} from '#/widgets/todo/todo-toolbar';
import {Separator} from '#/widgets/ui/separator';

async function readTextFile(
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

export function TasksPage() {
	const [, navigate] = useLocation();
	const {
		todos,
		tags,
		error,
		setError,
		openCount,
		doneCount,
		addTodo,
		toggleTodo,
		toggleTodoTag,
		deleteTodo,
		clearCompleted,
		openManageTags,
	} = useTodoWorkspace();

	const [draftTitle, setDraftTitle] = useState('');
	const [draftContent, setDraftContent] = useState('');
	const [draftTags, setDraftTags] = useState<string[]>([]);
	const [attachedFileName, setAttachedFileName] = useState<string | null>(
		null,
	);
	const [filter, setFilter] = useState<Filter>('all');
	const [selectedTag, setSelectedTag] = useState<string | null>(null);

	const composerInputRef = useRef<HTMLInputElement | null>(null);
	const composerFileRef = useRef<HTMLInputElement | null>(null);

	const activeDraftTags = draftTags.filter(t => tags.includes(t));
	const activeTag =
		selectedTag && tags.includes(selectedTag) ? selectedTag : null;

	const visibleTodos = todos.filter(t => {
		if (filter === 'open' && t.completed) {
			return false;
		}
		if (filter === 'done' && !t.completed) {
			return false;
		}
		if (activeTag && !(t.tags ?? []).includes(activeTag)) {
			return false;
		}
		return true;
	});

	const emptyCopy = activeTag
		? `No tasks tagged #${activeTag}.`
		: filter === 'open'
			? 'Nothing left to do.'
			: filter === 'done'
				? 'No finished tasks yet.'
				: 'Nothing on the list yet.';

	const handleComposerFile = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file) {
			return;
		}

		const result = await readTextFile(file);
		if (!result.ok) {
			setError(result.error);
			return;
		}

		setAttachedFileName(file.name);
		setDraftContent(result.text);
		if (!draftTitle.trim()) {
			setDraftTitle(stripMdExtension(file.name) || 'Untitled note');
		}
		setError(null);
		composerInputRef.current?.focus();
	};

	const clearAttachedFile = () => {
		setAttachedFileName(null);
		setDraftContent('');
		if (composerFileRef.current) {
			composerFileRef.current.value = '';
		}
	};

	const handleAdd = async () => {
		const title =
			draftTitle.trim() ||
			(attachedFileName ? stripMdExtension(attachedFileName) : '');
		if (!title) {
			return;
		}

		const created = await addTodo(title, draftContent, activeDraftTags);
		if (!created) {
			return;
		}
		setDraftTitle('');
		setDraftTags([]);
		clearAttachedFile();
		composerInputRef.current?.focus();
	};

	const openDetail = (todo: Todo) => {
		setError(null);
		navigate(`/tasks/${encodeURIComponent(todo.id)}`);
	};

	return (
		<>
			<TodoHeader openCount={openCount} />

			<TodoComposer
				draftTitle={draftTitle}
				draftTags={activeDraftTags}
				availableTags={tags}
				attachedFileName={attachedFileName}
				inputRef={composerInputRef}
				fileInputRef={composerFileRef}
				onTitleChange={setDraftTitle}
				onToggleDraftTag={tag =>
					setDraftTags(prev => toggleTagInList(prev, tag))
				}
				onOpenManageTags={openManageTags}
				onFileSelect={handleComposerFile}
				onClearFile={clearAttachedFile}
				onAdd={handleAdd}
			/>

			<TodoToolbar
				filter={filter}
				selectedTag={activeTag}
				availableTags={tags}
				totalCount={todos.length}
				openCount={openCount}
				doneCount={doneCount}
				onFilterChange={setFilter}
				onTagChange={setSelectedTag}
				onOpenManageTags={openManageTags}
				onClearDone={clearCompleted}
			/>

			<Separator />

			{error && (
				<p className="mt-2 text-xs text-destructive" role="alert">
					{error}
				</p>
			)}

			<TodoList
				todos={visibleTodos}
				availableTags={tags}
				emptyCopy={emptyCopy}
				onToggle={toggleTodo}
				onToggleTag={toggleTodoTag}
				onOpenManageTags={openManageTags}
				onOpen={openDetail}
				onDelete={deleteTodo}
			/>
		</>
	);
}
