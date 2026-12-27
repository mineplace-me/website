import {
  type ReadonlySignal,
  type Signal,
  useVisibleTask$,
} from '@qwik.dev/core';

const transitionDuration = 300;
const keyEvents = ['keydown', 'keyup', 'keypress'] as const;

function keepKeysInsideDialog(event: KeyboardEvent) {
  if (event.key !== 'Escape') event.stopPropagation();
}

export function syncDialog(
  dialog: HTMLDialogElement,
  visible: Signal<boolean>,
  open: boolean
) {
  if (!open && !dialog.open) return;

  for (const name of keyEvents)
    dialog.addEventListener(name, keepKeysInsideDialog);
  function removeListeners() {
    for (const name of keyEvents)
      dialog.removeEventListener(name, keepKeysInsideDialog);
  }

  if (open) {
    if (!dialog.open) dialog.showModal();
    const frame = requestAnimationFrame(() => {
      visible.value = true;
    });
    return () => {
      cancelAnimationFrame(frame);
      removeListeners();
    };
  }

  visible.value = false;
  const timer = setTimeout(() => {
    dialog.close();
    removeListeners();
  }, transitionDuration);
  return () => {
    clearTimeout(timer);
    removeListeners();
  };
}

export function useDialogTransition(
  ref: ReadonlySignal<HTMLDialogElement | undefined>,
  visible: Signal<boolean>,
  isOpen: ReadonlySignal<boolean>
) {
  // A closed native dialog may never intersect the viewport.
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => isOpen.value);
      if (!ref.value) return;
      const dispose = syncDialog(ref.value, visible, open);
      if (dispose) cleanup(dispose);
    },
    { strategy: 'document-ready' }
  );
}
