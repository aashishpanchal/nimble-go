import type {ReactNode} from 'react';

export function AppShell({children}: {children: ReactNode}) {
	return (
		<>
			<div className="titlebar-drag" aria-hidden="true" />
			<main className="mx-auto flex h-full w-full max-w-170 flex-col px-8 pt-12 pb-6">
				{children}
			</main>
		</>
	);
}
