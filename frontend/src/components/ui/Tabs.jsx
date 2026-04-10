import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '../../lib/utils';

export function Tabs({ value, onValueChange, children, className }) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={className}>
      {children}
    </RadixTabs.Root>
  );
}

export function TabsList({ children, className }) {
  return (
    <RadixTabs.List className={cn('flex gap-1 p-1 bg-dark-800 rounded-lg border border-dark-700', className)}>
      {children}
    </RadixTabs.List>
  );
}

export function TabsTrigger({ value, children, className }) {
  return (
    <RadixTabs.Trigger
      value={value}
      className={cn(
        'px-4 py-2 text-sm font-medium rounded-md transition-all duration-200',
        'text-dark-400 hover:text-dark-200',
        'data-[state=active]:bg-dark-700 data-[state=active]:text-accent-teal data-[state=active]:shadow-sm',
        className
      )}
    >
      {children}
    </RadixTabs.Trigger>
  );
}

export function TabsContent({ value, children, className }) {
  return (
    <RadixTabs.Content value={value} className={cn('mt-4 animate-fade-in', className)}>
      {children}
    </RadixTabs.Content>
  );
}
