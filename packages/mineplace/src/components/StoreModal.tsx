import { $, component$, Signal, useSignal, useStore } from '@qwik.dev/core';
import { useDialogTransition } from './dialog';
import { clearCheckout, type CheckoutState, submitCheckout } from '~/checkout';
import type { useCheckout } from '~/routes/index';
import User from 'lucide-icons-qwik/icons/User';
import X from 'lucide-icons-qwik/icons/X';
import Sparkles from 'lucide-icons-qwik/icons/Sparkles';
const Mineplace = '/branding/icon.svg';

export type Package = {
  id: string;
  name: string;
  price: number;
  dust: number;
  color: string;
  popular?: boolean;
};

export const packages: Package[] = [
  {
    id: 'pkg_1',
    name: '20,000 Dust',
    price: 4.99,
    dust: 20000,
    color: 'from-gray-300 to-gray-500',
  },
  {
    id: 'pkg_2',
    name: '45,000 Dust',
    price: 9.99,
    dust: 45000,
    color: 'from-green-400 to-emerald-600',
  },
  {
    id: 'pkg_3',
    name: '100,000 Dust',
    price: 19.99,
    dust: 100000,
    color: 'from-blue-400 to-indigo-600',
  },
  {
    id: 'pkg_4',
    name: '150,000 Dust',
    price: 29.99,
    dust: 150000,
    color: 'from-purple-400 to-purple-700',
  },
  {
    id: 'pkg_5',
    name: '300,000 Dust',
    price: 49.99,
    dust: 300000,
    color: 'from-pink-400 to-rose-600',
  },
  {
    id: 'pkg_6',
    name: '750,000 Dust',
    price: 99.99,
    dust: 750000,
    color: 'from-yellow-400 to-amber-600',
  },
];

export type StoreModalProps = {
  isOpen: Signal<boolean>;
  checkoutAction: ReturnType<typeof useCheckout>;
};

export const StoreModal = component$<StoreModalProps>(
  ({ isOpen, checkoutAction }) => {
    const username = useSignal('');
    const checkout = useStore<CheckoutState>({ attempt: 0 });
    const pending = !!checkout.packageId && !checkout.error;
    const disabled = username.value.length < 3 || pending;
    const close = $(() => {
      clearCheckout(checkout);
      isOpen.value = false;
    });
    const dialogRef = useSignal<HTMLDialogElement>();
    const isVisible = useSignal(false);

    useDialogTransition(dialogRef, isVisible, isOpen);

    return (
      <dialog
        ref={dialogRef}
        aria-labelledby="store-title"
        preventdefault:cancel
        onCancel$={close}
        class={{
          'text-lum-text m-0 h-full max-h-none w-full max-w-none items-center justify-center border-none bg-transparent p-4 transition-all duration-300 outline-none open:flex lg:p-8': true,
          'pointer-events-none scale-95 opacity-0 backdrop:opacity-0':
            !isVisible.value,
          'scale-100 opacity-100 backdrop:opacity-100': isVisible.value,
          'backdrop:bg-black/20 backdrop:backdrop-blur-sm backdrop:transition-all backdrop:duration-300': true,
        }}
        onClick$={(e, el) => {
          if (e.target === el) void close();
        }}
      >
        <div class="lum-card dark:lum-grad-bg-gray-900/95 rounded-lum relative z-10 max-h-full w-full max-w-6xl overflow-y-auto overscroll-contain border border-gray-500/50 p-4 drop-shadow-2xl backdrop-blur-2xl sm:p-6 lg:p-10">
          <div class="mt-2 mb-8 flex flex-col justify-between gap-4 sm:gap-6 lg:flex-row lg:items-center">
            <div class="flex items-center gap-3 pr-9 sm:gap-4 lg:pr-0">
              <img
                src={Mineplace}
                width={64}
                height={64}
                alt="Mineplace Logo"
                class="size-12 sm:size-16"
              />
              <div>
                <h1
                  id="store-title"
                  class="flex items-center gap-3 text-4xl font-bold lg:text-5xl"
                >
                  Store
                </h1>
                <p class="text-lum-text-secondary mt-1 sm:text-lg">
                  Support the server and in return get some blocks to place.
                </p>
              </div>
            </div>
            <div class="lum-card dark:lum-bg-gray-800/50 flex min-w-0 flex-col gap-3 p-3 sm:p-4 lg:min-w-[300px]">
              <label
                for="store-username"
                class="flex items-center gap-2 font-bold sm:text-lg"
              >
                <User size={20} />
                Minecraft Username
              </label>
              <input
                id="store-username"
                type="text"
                placeholder="Notch"
                readOnly={pending}
                class="lum-input rounded-lum-2 w-full min-w-0 text-lg"
                value={username.value}
                onInput$={(_, el) => {
                  if (checkout.error) clearCheckout(checkout);
                  username.value = el.value;
                }}
              />
            </div>
            <button
              aria-label="Close store"
              onClick$={close}
              class="lum-btn lum-bg-transparent absolute top-3 right-3 self-start rounded-full p-2 hover:bg-gray-500/30 lg:static"
            >
              <X size={24} />
            </button>
          </div>

          <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                class={{
                  'lum-card lum-bg-gray-900 group relative flex flex-col p-3 text-white transition-all duration-300 hover:-translate-y-2 sm:p-6': true,
                  'border-2 border-transparent hover:border-emerald-500/50':
                    checkout.packageId !== pkg.id,
                  'border-2 border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]':
                    checkout.packageId === pkg.id,
                  'overflow-hidden': true,
                }}
              >
                {pkg.popular && (
                  <div class="absolute top-4 right-[-32px] z-10 rotate-45 bg-amber-500 px-10 py-1 text-xs font-bold text-black shadow-lg">
                    POPULAR
                  </div>
                )}

                <div
                  class={`absolute inset-0 bg-gradient-to-br opacity-10 ${pkg.color} pointer-events-none transition-opacity group-hover:opacity-20`}
                ></div>

                <div class="z-10 flex flex-1 flex-col gap-4">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <h3 class="font-minecraft flex flex-col text-2xl font-bold">
                      <span
                        class={`bg-gradient-to-r ${pkg.color} inline-flex items-center gap-2 bg-clip-text text-transparent`}
                      >
                        {pkg.dust.toLocaleString()}
                        <Sparkles size={20} class="text-yellow-400" />
                      </span>
                      <span class="text-white">Dust</span>
                    </h3>
                    <span class="lum-card bg-black/50 px-3 py-1 text-xl font-bold text-white">
                      ${pkg.price}
                    </span>
                  </div>
                  <div class="mt-auto pt-6">
                    <form
                      method="post"
                      action={checkoutAction.actionPath}
                      preventdefault:submit
                      onSubmit$={async (event) => {
                        if (username.value.length < 3) return;
                        await submitCheckout(
                          checkout,
                          pkg.id,
                          () => checkoutAction.submit(event),
                          (url) => window.location.assign(url)
                        );
                      }}
                    >
                      <input
                        type="hidden"
                        name="username"
                        value={username.value}
                      />
                      <input type="hidden" name="packageId" value={pkg.id} />
                      <button
                        type="submit"
                        class={{
                          'lum-btn rounded-lum-2 w-full p-3 font-bold text-white transition-all sm:p-4 sm:text-lg': true,
                          'lum-grad-bg-gray-600 cursor-not-allowed opacity-50':
                            disabled,
                          'lum-grad-bg-emerald-600 hover:lum-grad-bg-emerald-500':
                            !disabled,
                        }}
                        disabled={disabled}
                      >
                        {pending && checkout.packageId === pkg.id
                          ? 'Processing...'
                          : `Purchase for $${pkg.price}`}
                      </button>
                      {checkout.packageId === pkg.id && checkout.error && (
                        <p role="alert" class="mt-2 text-sm text-red-200">
                          {checkout.error}
                        </p>
                      )}
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </dialog>
    );
  }
);
