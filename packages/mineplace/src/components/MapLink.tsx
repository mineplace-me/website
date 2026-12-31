import { component$, useSignal, useTask$ } from '@qwik.dev/core';
import Link2 from 'lucide-icons-qwik/icons/Link2';
import X from 'lucide-icons-qwik/icons/X';
import { copyMapLink } from '~/map-link';

export const MapLink = component$(({ disabled }: { disabled?: boolean }) => {
  const feedback = useSignal<Awaited<ReturnType<typeof copyMapLink>>>();
  const copying = useSignal(false);

  useTask$(({ track, cleanup }) => {
    const result = track(() => feedback.value);
    if (!result || result.status === 'manual') return;
    const timer = setTimeout(() => {
      feedback.value = undefined;
    }, 2500);
    cleanup(() => clearTimeout(timer));
  });

  return (
    <div class="relative">
      <button
        type="button"
        disabled={disabled}
        aria-label="Copy link to this map view"
        title="Copy link to this map view"
        class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
        onClick$={async () => {
          if (copying.value) return;
          copying.value = true;
          try {
            feedback.value = await copyMapLink();
          } finally {
            copying.value = false;
          }
        }}
      >
        <Link2 size={24} />
      </button>
      <div role="status" class="absolute bottom-0 left-full z-10 ml-3">
        {feedback.value && (
          <div class="lum-card rounded-lum-2 w-max max-w-[65vw] gap-2 p-3 text-sm shadow-lg backdrop-blur-lg">
            {feedback.value.status === 'unavailable' &&
              'Map not ready. Try again shortly.'}
            {feedback.value.status === 'copied' && 'Map link copied'}
            {feedback.value.status === 'manual' && (
              <>
                <label class="flex min-w-0 flex-col gap-1">
                  Select this link to copy it
                  <input
                    type="text"
                    readOnly
                    class="lum-input rounded-lum-2 w-full select-all"
                    value={feedback.value.link}
                    onFocus$={(_, el) => el.select()}
                    onClick$={(_, el) => el.select()}
                  />
                </label>
                <button
                  type="button"
                  class="lum-btn lum-bg-transparent p-1"
                  aria-label="Close map link"
                  onClick$={() => {
                    feedback.value = undefined;
                  }}
                >
                  <X size={16} />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
