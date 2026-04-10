import * as RadixTooltip from '@radix-ui/react-tooltip';

export default function Tooltip({ children, content, side = 'top' }) {
  return (
    <RadixTooltip.Provider delayDuration={300}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            className="px-3 py-1.5 bg-dark-700 text-dark-200 text-xs rounded-lg border border-dark-600 shadow-lg z-50 animate-fade-in"
            sideOffset={5}
          >
            {content}
            <RadixTooltip.Arrow className="fill-dark-700" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
