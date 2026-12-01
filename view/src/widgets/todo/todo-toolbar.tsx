import {Filter as FilterIcon, Tag, Trash2} from 'lucide-react';
import {Button} from '#/widgets/ui/button';
import {ButtonGroup} from '#/widgets/ui/button-group';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '#/widgets/ui/dropdown-menu';
import {Tabs, TabsList, TabsTrigger} from '#/widgets/ui/tabs';
import type {Filter} from '#/lib/format';

interface TodoToolbarProps {
	filter: Filter;
	selectedTag: string | null;
	availableTags: string[];
	totalCount: number;
	openCount: number;
	doneCount: number;
	onFilterChange: (filter: Filter) => void;
	onTagChange: (tag: string | null) => void;
	onOpenManageTags: () => void;
	onClearDone: () => void;
}

export function TodoToolbar({
	filter,
	selectedTag,
	availableTags,
	totalCount,
	openCount,
	doneCount,
	onFilterChange,
	onTagChange,
	onOpenManageTags,
	onClearDone,
}: TodoToolbarProps) {
	const tabs = [
		{key: 'all', label: 'All', count: totalCount},
		{key: 'open', label: 'Open', count: openCount},
		{key: 'done', label: 'Done', count: doneCount},
	] as const;

	return (
		<div className="wails-no-drag flex items-center justify-between gap-2 pt-3 pb-1.5">
			<Tabs
				value={filter}
				onValueChange={value => onFilterChange(value as Filter)}>
				<TabsList variant="line">
					{tabs.map(tab => (
						<TabsTrigger key={tab.key} value={tab.key}>
							<span>{tab.label}</span>
							<span className="text-xs text-muted-foreground tabular-nums">
								{tab.count}
							</span>
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			<ButtonGroup>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={onOpenManageTags}>
					<Tag data-icon="inline-start" aria-hidden="true" />
					<span>Tags</span>
				</Button>

				{availableTags.length > 0 && (
					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<Button type="button" variant="outline" size="sm" />
							}>
							<FilterIcon data-icon="inline-start" aria-hidden="true" />
							<span>{selectedTag ? `#${selectedTag}` : 'All tags'}</span>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-44">
							<DropdownMenuGroup>
								<DropdownMenuLabel>Filter by tag</DropdownMenuLabel>
								<DropdownMenuRadioGroup
									value={selectedTag ?? ''}
									onValueChange={value => onTagChange(value || null)}>
									<DropdownMenuRadioItem value="">
										All tags
									</DropdownMenuRadioItem>
									<DropdownMenuSeparator />
									{availableTags.map(tag => (
										<DropdownMenuRadioItem key={tag} value={tag}>
											#{tag}
										</DropdownMenuRadioItem>
									))}
								</DropdownMenuRadioGroup>
							</DropdownMenuGroup>
						</DropdownMenuContent>
					</DropdownMenu>
				)}

				{doneCount > 0 && (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onClearDone}
						className="text-muted-foreground hover:text-destructive">
						<Trash2 data-icon="inline-start" aria-hidden="true" />
						<span>Clear done</span>
					</Button>
				)}
			</ButtonGroup>
		</div>
	);
}
