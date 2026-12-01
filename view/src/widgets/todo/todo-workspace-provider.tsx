import {Component, Suspense, use, useState} from 'react';
import type {ReactNode} from 'react';
import {TodoService} from '#bindings/nimble/src';
import type {Todo} from '#bindings/nimble/src/models';
import {TodoWorkspaceContext, useTodos} from '#/hooks/use-todos';
import {TagManagerDialog} from '#/widgets/todo/tag-manager-dialog';
import {Button} from '#/widgets/ui/button';

interface WorkspaceData {
	todos: Todo[];
	tags: string[];
}

function loadWorkspaceData(): Promise<WorkspaceData> {
	return Promise.all([TodoService.List(), TodoService.ListTags()]).then(
		([items, tagList]) => ({
			todos: items ?? [],
			tags: tagList ?? [],
		}),
	);
}

interface WorkspaceErrorBoundaryProps {
	onReset: () => void;
	children: ReactNode;
}

interface WorkspaceErrorBoundaryState {
	error: Error | null;
}

class WorkspaceErrorBoundary extends Component<
	WorkspaceErrorBoundaryProps,
	WorkspaceErrorBoundaryState
> {
	state: WorkspaceErrorBoundaryState = {error: null};

	static getDerivedStateFromError(
		error: Error,
	): WorkspaceErrorBoundaryState {
		return {error};
	}

	render() {
		if (this.state.error) {
			return (
				<div className="wails-no-drag flex flex-1 flex-col items-center justify-center gap-3 text-center">
					<p className="text-sm text-destructive" role="alert">
						{this.state.error.message}
					</p>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => {
							this.setState({error: null});
							this.props.onReset();
						}}>
						Retry
					</Button>
				</div>
			);
		}
		return this.props.children;
	}
}

function TodoWorkspaceContent({
	dataPromise,
	children,
}: {
	dataPromise: Promise<WorkspaceData>;
	children: ReactNode;
}) {
	const {todos: initialTodos, tags: initialTags} = use(dataPromise);
	const workspace = useTodos(initialTodos, initialTags);
	const [tagDialogOpen, setTagDialogOpen] = useState(false);

	return (
		<TodoWorkspaceContext
			value={{
				...workspace,
				openManageTags: () => setTagDialogOpen(true),
			}}>
			{children}

			<TagManagerDialog
				open={tagDialogOpen}
				tags={workspace.tags}
				onOpenChange={setTagDialogOpen}
				onCreateTag={workspace.createTag}
				onRenameTag={workspace.renameTag}
				onDeleteTag={workspace.deleteTag}
			/>
		</TodoWorkspaceContext>
	);
}

export function TodoWorkspaceProvider({children}: {children: ReactNode}) {
	const [dataPromise, setDataPromise] = useState(loadWorkspaceData);

	return (
		<WorkspaceErrorBoundary
			onReset={() => setDataPromise(loadWorkspaceData())}>
			<Suspense
				fallback={
					<div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
						Loading tasks...
					</div>
				}>
				<TodoWorkspaceContent dataPromise={dataPromise}>
					{children}
				</TodoWorkspaceContent>
			</Suspense>
		</WorkspaceErrorBoundary>
	);
}
