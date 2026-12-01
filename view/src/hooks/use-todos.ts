import {
	createContext,
	use,
	useOptimistic,
	useState,
	useTransition,
} from 'react';
import {TodoService} from '#bindings/nimble/src';
import type {Todo} from '#bindings/nimble/src/models';
import {toggleTagInList} from '#/lib/format';

type OptimisticTodoAction =
	| {type: 'add'; todo: Todo}
	| {type: 'update'; todo: Todo}
	| {type: 'toggle'; id: string}
	| {type: 'toggleTag'; id: string; tag: string}
	| {type: 'delete'; id: string}
	| {type: 'clearCompleted'};

function reduceOptimisticTodos(
	state: Todo[],
	action: OptimisticTodoAction,
): Todo[] {
	switch (action.type) {
		case 'add':
			return [action.todo, ...state];
		case 'update':
			return state.map(t => (t.id === action.todo.id ? action.todo : t));
		case 'toggle':
			return state.map(t =>
				t.id === action.id ? {...t, completed: !t.completed} : t,
			);
		case 'toggleTag':
			return state.map(t =>
				t.id === action.id
					? {...t, tags: toggleTagInList(t.tags ?? [], action.tag)}
					: t,
			);
		case 'delete':
			return state.filter(t => t.id !== action.id);
		case 'clearCompleted':
			return state.filter(t => !t.completed);
	}
}

export function useTodos(initialTodos: Todo[], initialTags: string[]) {
	const [todos, setTodos] = useState<Todo[]>(initialTodos);
	const [tags, setTags] = useState<string[]>(initialTags);
	const [error, setError] = useState<string | null>(null);
	const [isMutating, startTransition] = useTransition();
	const [optimisticTodos, applyOptimistic] = useOptimistic(
		todos,
		reduceOptimisticTodos,
	);

	const openCount = optimisticTodos.filter(t => !t.completed).length;
	const doneCount = optimisticTodos.length - openCount;

	const refreshState = async () => {
		const [items, tagList] = await Promise.all([
			TodoService.List(),
			TodoService.ListTags(),
		]);
		startTransition(() => {
			setTodos(items ?? []);
			setTags(tagList ?? []);
		});
	};

	const captureError = (err: unknown) => {
		startTransition(() => {
			setError(err instanceof Error ? err.message : String(err));
		});
	};

	const runOptimistic = <T>(
		action: OptimisticTodoAction,
		task: () => Promise<T>,
		fallback: T,
	): Promise<T> =>
		new Promise(resolve => {
			startTransition(async () => {
				applyOptimistic(action);
				try {
					resolve(await task());
				} catch (err) {
					captureError(err);
					resolve(fallback);
				}
			});
		});

	const addTodo = (
		title: string,
		content: string,
		todoTags: string[],
	): Promise<Todo | null> => {
		const optimisticTodo: Todo = {
			id: `optimistic-${Date.now()}`,
			title,
			content,
			tags: [...todoTags],
			completed: false,
			createdAt: Math.floor(Date.now() / 1000),
		};

		return runOptimistic(
			{type: 'add', todo: optimisticTodo},
			async () => {
				const created = await TodoService.Add(title, content, todoTags);
				startTransition(() => {
					setTodos(prev => [created, ...prev]);
					setError(null);
				});
				return created;
			},
			null,
		);
	};

	const updateTodo = (
		id: string,
		title: string,
		content: string,
		todoTags: string[],
	): Promise<Todo | null> => {
		const existing = todos.find(t => t.id === id);
		const optimisticTodo: Todo = {
			id,
			title,
			content,
			tags: [...todoTags],
			completed: existing?.completed ?? false,
			createdAt: existing?.createdAt ?? Math.floor(Date.now() / 1000),
		};

		return runOptimistic(
			{type: 'update', todo: optimisticTodo},
			async () => {
				const updated = await TodoService.Update(
					id,
					title,
					content,
					todoTags,
				);
				startTransition(() => {
					setTodos(prev => prev.map(t => (t.id === id ? updated : t)));
					setError(null);
				});
				return updated;
			},
			null,
		);
	};

	const toggleTodo = (id: string) => {
		void runOptimistic(
			{type: 'toggle', id},
			async () => {
				const updated = await TodoService.Toggle(id);
				startTransition(() => {
					setTodos(prev => prev.map(t => (t.id === id ? updated : t)));
					setError(null);
				});
			},
			undefined,
		);
	};

	const toggleTodoTag = (
		todo: Todo,
		tag: string,
	): Promise<Todo | null> => {
		const nextTags = toggleTagInList(todo.tags ?? [], tag);
		return runOptimistic(
			{type: 'toggleTag', id: todo.id, tag},
			async () => {
				const updated = await TodoService.Update(
					todo.id,
					todo.title,
					todo.content,
					nextTags,
				);
				startTransition(() => {
					setTodos(prev =>
						prev.map(t => (t.id === todo.id ? updated : t)),
					);
					setError(null);
				});
				return updated;
			},
			null,
		);
	};

	const deleteTodo = (id: string): Promise<boolean> =>
		runOptimistic(
			{type: 'delete', id},
			async () => {
				await TodoService.Delete(id);
				startTransition(() => {
					setTodos(prev => prev.filter(t => t.id !== id));
					setError(null);
				});
				return true;
			},
			false,
		);

	const clearCompleted = () => {
		void runOptimistic(
			{type: 'clearCompleted'},
			async () => {
				await TodoService.ClearCompleted();
				startTransition(() => {
					setTodos(prev => prev.filter(t => !t.completed));
					setError(null);
				});
			},
			undefined,
		);
	};

	const createTag = async (name: string) => {
		const nextTags = await TodoService.CreateTag(name);
		startTransition(() => {
			setTags(nextTags ?? []);
		});
	};

	const renameTag = async (oldName: string, newName: string) => {
		await TodoService.RenameTag(oldName, newName);
		await refreshState();
	};

	const deleteTag = async (name: string) => {
		await TodoService.DeleteTag(name);
		await refreshState();
	};

	return {
		todos: optimisticTodos,
		tags,
		error,
		isMutating,
		setError,
		openCount,
		doneCount,
		addTodo,
		updateTodo,
		toggleTodo,
		toggleTodoTag,
		deleteTodo,
		clearCompleted,
		createTag,
		renameTag,
		deleteTag,
	};
}

export type TodoWorkspaceValue = ReturnType<typeof useTodos> & {
	openManageTags: () => void;
};

export const TodoWorkspaceContext =
	createContext<TodoWorkspaceValue | null>(null);

export function useTodoWorkspace(): TodoWorkspaceValue {
	const value = use(TodoWorkspaceContext);
	if (!value) {
		throw new Error(
			'useTodoWorkspace must be used inside TodoWorkspaceProvider',
		);
	}
	return value;
}
