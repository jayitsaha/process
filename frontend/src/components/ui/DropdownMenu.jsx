import * as RadixDropdown from '@radix-ui/react-dropdown-menu';
import { cn } from '../../lib/utils';

export function DropdownMenu({ children }) {
  return <RadixDropdown.Root>{children}</RadixDropdown.Root>;
}

export function DropdownMenuTrigger({ children, asChild = true }) {
  return <RadixDropdown.Trigger asChild={asChild}>{children}</RadixDropdown.Trigger>;
}

export function DropdownMenuContent({ children, className, align = 'end' }) {
  return (
    <RadixDropdown.Portal>
      <RadixDropdown.Content
        align={align}
        sideOffset={5}
        className={cn(
          'min-w-[180px] bg-dark-800 border border-dark-600 rounded-lg shadow-xl p-1 z-50 animate-slide-down',
          className
        )}
      >
        {children}
      </RadixDropdown.Content>
    </RadixDropdown.Portal>
  );
}

export function DropdownMenuItem({ children, className, ...props }) {
  return (
    <RadixDropdown.Item
      className={cn(
        'flex items-center gap-2 px-3 py-2 text-sm text-dark-200 rounded-md cursor-pointer outline-none',
        'hover:bg-dark-700 hover:text-dark-100 transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </RadixDropdown.Item>
  );
}

export function DropdownMenuSeparator() {
  return <RadixDropdown.Separator className="h-px bg-dark-700 my-1" />;
}
