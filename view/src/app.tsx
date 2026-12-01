import {Suspense, lazy} from 'react';
import {Redirect, Route, Switch} from 'wouter';
import {TasksPage} from '#/pages/tasks-page';
import {AppShell} from '#/widgets/todo/app-shell';
import {TodoWorkspaceProvider} from '#/widgets/todo/todo-workspace-provider';

const TaskDetailPage = lazy(() =>
	import('#/pages/task-detail-page').then(m => ({
		default: m.TaskDetailPage,
	})),
);

function App() {
	return (
		<AppShell>
			<TodoWorkspaceProvider>
				<Switch>
					<Route path="/" component={TasksPage} />
					<Route path="/tasks/:id">
						{params => (
							<Suspense
								fallback={
									<div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
										Loading task...
									</div>
								}>
								<TaskDetailPage taskId={decodeURIComponent(params.id)} />
							</Suspense>
						)}
					</Route>
					<Route>
						<Redirect to="/" replace />
					</Route>
				</Switch>
			</TodoWorkspaceProvider>
		</AppShell>
	);
}

export default App;
