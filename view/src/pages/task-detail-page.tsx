import {Redirect, useLocation} from 'wouter';
import {useTodoWorkspace} from '#/hooks/use-todos';
import {TodoDetail} from '#/widgets/todo/todo-detail';

export function TaskDetailPage({taskId}: {taskId: string}) {
	const [, navigate] = useLocation();
	const {
		todos,
		tags,
		error,
		setError,
		toggleTodo,
		updateTodo,
		openManageTags,
	} = useTodoWorkspace();

	const todo = todos.find(t => t.id === taskId);
	if (!todo) {
		return <Redirect to="/" replace />;
	}

	return (
		<TodoDetail
			key={todo.id}
			todo={todo}
			availableTags={tags}
			error={error}
			onClearError={() => setError(null)}
			onError={setError}
			onBack={() => {
				setError(null);
				navigate('/');
			}}
			onToggle={() => toggleTodo(todo.id)}
			onUpdate={updateTodo}
			onOpenManageTags={openManageTags}
		/>
	);
}
