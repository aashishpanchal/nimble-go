import {Settings2, Tag} from 'lucide-react';
import {Button} from '#/widgets/ui/button';
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '#/widgets/ui/dropdown-menu';

interface TagPickerMenuProps {
	availableTags: string[];
	selectedTags: string[];
	onToggleTag: (tag: string) => void;
	onOpenManageTags: () => void;
	compact?: boolean;
	align?: 'start' | 'center' | 'end';
	buttonSize?: 'default' | 'sm' | 'lg' | 'icon-xs' | 'icon-sm';
}

export function TagPickerMenu({
	availableTags,
	selectedTags,
	onToggleTag,
	onOpenManageTags,
	compact = false,
	align = 'end',
	buttonSize = compact ? 'icon-xs' : 'sm',
}: TagPickerMenuProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						type="button"
						variant={compact ? 'ghost' : 'outline'}
						size={buttonSize}
						title="Choose tags"
						aria-label="Choose tags"
						className={
							compact
								? 'text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100'
								: undefined
						}
					/>
				}>
				<Tag
					data-icon={compact ? undefined : 'inline-start'}
					aria-hidden="true"
				/>
				{!compact && (
					<span>
						{selectedTags.length > 0
							? `Tags (${selectedTags.length})`
							: 'Tags'}
					</span>
				)}
			</DropdownMenuTrigger>

			<DropdownMenuContent align={align} className="w-48">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Choose tags</DropdownMenuLabel>
					{availableTags.length === 0 ? (
						<DropdownMenuItem disabled>
							No tags created yet
						</DropdownMenuItem>
					) : (
						availableTags.map(tag => (
							<DropdownMenuCheckboxItem
								key={tag}
								checked={selectedTags.includes(tag)}
								onCheckedChange={() => onToggleTag(tag)}>
								<span>#{tag}</span>
							</DropdownMenuCheckboxItem>
						))
					)}
				</DropdownMenuGroup>

				<DropdownMenuSeparator />

				<DropdownMenuGroup>
					<DropdownMenuItem onClick={onOpenManageTags}>
						<Settings2 aria-hidden="true" />
						<span>Manage tags</span>
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
