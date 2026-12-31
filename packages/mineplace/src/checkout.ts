import type { useCheckout } from './routes';

type CheckoutAction = ReturnType<typeof useCheckout>;

export type CheckoutState = {
  attempt: number;
  packageId?: string;
  error?: string;
};

export function clearCheckout(state: CheckoutState) {
  state.attempt++;
  state.packageId = undefined;
  state.error = undefined;
}

// An action can resolve after the dialog closes, or reject before the server
// can return a validation error. Only the current attempt owns the dialog.
export async function submitCheckout(
  state: CheckoutState,
  packageId: string,
  submit: () => ReturnType<CheckoutAction['submit']>,
  navigate: (url: string) => void
) {
  if (state.packageId && !state.error) return;
  const attempt = ++state.attempt;
  state.packageId = packageId;
  state.error = undefined;

  try {
    const { value } = await submit();
    if (attempt !== state.attempt) return;
    if (value?.success && typeof value.checkoutUrl === 'string') {
      const url = new URL(value.checkoutUrl);
      if (url.protocol === 'https:') {
        navigate(url.href);
        return;
      }
    }
    const message: unknown =
      value?.fieldErrors?.username?.[0] ?? value?.message;
    if (typeof message === 'string' && message) {
      state.error = message;
      return;
    }
  } catch {
    if (attempt !== state.attempt) return;
  }
  state.error = 'Could not open checkout. Please try again.';
}
