import {
  component$,
  PropsOf,
  QRL,
  Slot,
  useId,
  useSignal,
} from '@qwik.dev/core';
import { DropdownButton, getClassObject } from '@luminescent/ui-qwik';

interface AccordionProps extends PropsOf<'button'> {
  pcOnly?: boolean;
  onClick$?: QRL<() => void>;
}

export default component$(
  ({ pcOnly, class: className, onClick$, ...props }: AccordionProps) => {
    const isOpen = useSignal(false);
    const panelId = useId();

    return (
      <>
        <DropdownButton
          class={{
            'hidden sm:flex': !!pcOnly,
            ...getClassObject(className),
          }}
          opened={isOpen.value}
          aria-controls={panelId}
          aria-haspopup={false}
          {...props}
          onClick$={async () => {
            await onClick$?.();
            isOpen.value = !isOpen.value;
          }}
        >
          <Slot name="label" />
        </DropdownButton>
        <div
          id={panelId}
          inert={!isOpen.value}
          class={{
            'grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300': true,
            'grid-rows-[0fr]': !isOpen.value,
            'grid-rows-[1fr]': isOpen.value,
          }}
        >
          <div class="flex min-h-0 flex-col gap-2 overflow-hidden">
            <Slot />
          </div>
        </div>
      </>
    );
  }
);
