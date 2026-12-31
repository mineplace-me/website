import { expect, it, vi } from 'vite-plus/test';
import {
  clearCheckout,
  type CheckoutState,
  submitCheckout,
} from '../src/checkout';

const success = {
  value: { success: true, checkoutUrl: 'https://checkout.test/basket' },
};
const offline = {
  value: { success: false, message: 'The store is currently offline.' },
};

it('allows a retry after an unavailable store and a rejected request', async () => {
  const state: CheckoutState = { attempt: 0 };
  const navigate = vi.fn();
  await submitCheckout(
    state,
    'first',
    () => Promise.resolve(offline),
    navigate
  );
  expect(state.error).toBe(offline.value.message);
  await submitCheckout(
    state,
    'first',
    () => Promise.reject(new Error('Offline')),
    navigate
  );
  expect(state.error).toContain('try again');
  expect(navigate).not.toHaveBeenCalled();
  await submitCheckout(
    state,
    'second',
    () => Promise.resolve(success),
    navigate
  );
  expect(state.error).toBeUndefined();
  expect(navigate).toHaveBeenCalledExactlyOnceWith(success.value.checkoutUrl);
});

it('prevents overlapping submissions and ignores late responses after closing', async () => {
  const state: CheckoutState = { attempt: 0 };
  const navigate = vi.fn();
  let finish!: (result: typeof success) => void;
  const pending = new Promise<typeof success>((resolve) => {
    finish = resolve;
  });
  const attempt = submitCheckout(state, 'first', () => pending, navigate);
  const duplicate = vi.fn(() => Promise.resolve(success));
  await submitCheckout(state, 'second', duplicate, navigate);
  expect(duplicate).not.toHaveBeenCalled();
  clearCheckout(state);
  await submitCheckout(state, 'new', () => Promise.resolve(offline), navigate);
  finish(success);
  await attempt;
  expect(state.packageId).toBe('new');
  expect(state.error).toBe(offline.value.message);
  expect(navigate).not.toHaveBeenCalled();
});

it.each(['', 'invalid', 'http://checkout.test/basket'])(
  'recovers from an unusable checkout address %s',
  async (checkoutUrl) => {
    const state: CheckoutState = { attempt: 0 };
    const navigate = vi.fn();
    await submitCheckout(
      state,
      'first',
      () =>
        Promise.resolve({
          value: { success: true, checkoutUrl },
        }),
      navigate
    );
    expect(state.error).toContain('try again');
    expect(navigate).not.toHaveBeenCalled();
  }
);
