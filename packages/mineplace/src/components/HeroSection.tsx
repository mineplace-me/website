import {
  component$,
  useTask$,
  Signal,
  type QRL,
  useSignal,
  useComputed$,
} from '@qwik.dev/core';
import { useDialogTransition } from './dialog';
import Network from 'lucide-icons-qwik/icons/Network';
import Scale from 'lucide-icons-qwik/icons/Scale';
import Map from 'lucide-icons-qwik/icons/Map';
import ShoppingCart from 'lucide-icons-qwik/icons/ShoppingCart';
import SiDiscord from 'simple-icons-qwik/icons/SiDiscord';
import SiGithub from 'simple-icons-qwik/icons/SiGithub';
import { Luminescent, Birdflop } from '@luminescent/icons-qwik';
import QuartzDev from '~/components/QuartzDev';
import Accordion from '~/components/Accordion';
import { copyServerAddress, serverAddress } from './server-address';

const Mineplace = '/branding/icon.svg';

const ServerAddress = component$(() => {
  const status = useSignal<'idle' | 'copying' | 'copied' | 'manual'>('idle');

  useTask$(({ track, cleanup }) => {
    if (track(() => status.value) !== 'copied') return;
    const timer = setTimeout(() => {
      status.value = 'idle';
    }, 2500);
    cleanup(() => clearTimeout(timer));
  });

  return (
    <div class="flex flex-col gap-1">
      <button
        type="button"
        class="lum-btn rounded-lum-2 font-minecraft hover:lum-bg-gray-500 w-full cursor-pointer border-2 border-gray-500 hover:border-2"
        aria-label={`Copy server address ${serverAddress}. Bedrock port 19132`}
        onClick$={async () => {
          if (status.value === 'copying') return;
          status.value = 'copying';
          status.value = await copyServerAddress();
        }}
      >
        <Network size={20} />
        <span class="flex flex-col items-start">
          <span>{serverAddress}</span>
          <span class="text-lum-text-secondary text-xs">
            {status.value === 'copied' ? 'Copied!' : 'Copy IP'} · Bedrock port
            19132
          </span>
        </span>
      </button>
      <span
        role="status"
        class={{ 'sr-only': status.value !== 'manual', 'text-xs': true }}
      >
        {status.value === 'copied' && 'Server address copied'}
        {status.value === 'manual' &&
          'Select the address below to copy it manually.'}
      </span>
      {status.value === 'manual' && (
        <input
          type="text"
          class="lum-input rounded-lum-2 w-full select-all"
          aria-label="Server address"
          readOnly
          value={serverAddress}
          onFocus$={(_, input) => input.select()}
          onClick$={(_, input) => input.select()}
        />
      )}
    </div>
  );
});

export const SocialButtons = component$(() => (
  <div class="flex flex-col gap-2 sm:flex-row">
    <ServerAddress />
    <div class="mt-2 flex flex-1 justify-evenly gap-1 lg:mt-0">
      <a
        class="lum-btn rounded-lum-2 lum-bg-transparent fill-current p-2"
        aria-label="Discord"
        href="https://discord.gg/nmgtX5z"
      >
        <SiDiscord size={24} />
      </a>
      <a
        class="lum-btn rounded-lum-2 lum-bg-transparent fill-current p-2"
        aria-label="Luminescent on GitHub"
        href="https://github.com/LuminescentDev"
      >
        <SiGithub size={24} />
      </a>
      <a
        class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
        aria-label="Luminescent"
        href="https://luminescent.dev"
      >
        <Luminescent size={24} />
      </a>
      <a
        class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
        aria-label="Birdflop Hosting"
        href="https://birdflop.com"
      >
        <Birdflop size={24} />
      </a>
      <a
        class="lum-btn rounded-lum-2 lum-bg-transparent p-2"
        aria-label="QuartzDev"
        href="https://quartzdev.gg"
      >
        <QuartzDev width={24} height={24} class="min-h-6 min-w-6" />
      </a>
    </div>
  </div>
));

export type HeroSectionProps = {
  closed: Signal<boolean>;
  storeModalOpen: Signal<boolean>;
  onOpenMap$: QRL<() => void>;
};

export const HeroSection = component$<HeroSectionProps>(
  ({ closed, storeModalOpen, onOpenMap$ }) => {
    const dialogRef = useSignal<HTMLDialogElement>();
    const isVisible = useSignal(false);

    const isOpen = useComputed$(() => !closed.value);
    useDialogTransition(dialogRef, isVisible, isOpen);

    return (
      <dialog
        ref={dialogRef}
        aria-labelledby="home-title"
        preventdefault:cancel
        onCancel$={() => {
          closed.value = true;
        }}
        class={{
          'text-lum-text m-0 h-full max-h-none w-full max-w-none flex-col overflow-y-auto overscroll-contain border-none bg-transparent p-0 transition-all duration-300 outline-none open:flex lg:p-8': true,
          'pointer-events-none scale-95 opacity-0 backdrop:opacity-0':
            !isVisible.value,
          'scale-100 opacity-100 backdrop:opacity-100': isVisible.value,
          'backdrop:bg-black/20 backdrop:backdrop-blur-sm backdrop:transition-all backdrop:duration-300': true,
        }}
        onClick$={(e, el) => {
          if (e.target === el) closed.value = true;
        }}
      >
        <div
          class={{
            'lum-card dark:lum-grad-bg-gray-900 m-auto w-full shrink-0 justify-center p-4 backdrop-blur-xl sm:p-8 lg:p-16': true,
            'min-h-full rounded-none': true,
            'lg:rounded-lum lg:animate-in lg:fade-in lg:slide-in-from-top-6 lg:anim-duration-1000 lg:dark:lum-grad-bg-gray-900/80 lg:min-h-auto lg:w-auto lg:drop-shadow-xl': true,
          }}
        >
          <div class="mb-6 flex flex-col items-center gap-4 lg:flex-row">
            <img
              src={Mineplace}
              width={88}
              height={88}
              class="size-22 sm:size-32 lg:size-22"
              alt="Mineplace Logo"
            />
            <div class="flex flex-col items-center gap-1 lg:items-start">
              <h1 id="home-title" class="flex-1 text-4xl font-bold sm:text-5xl">
                Mineplace
              </h1>
              <a
                class="text-lum-text-secondary mt-2 flex items-center gap-1 font-normal hover:underline sm:text-lg"
                href="https://birdflop.com"
              >
                <Birdflop size={20} />
                Powered by Birdflop Hosting
              </a>
            </div>
            <p class="font-minecraft text-center text-2xl sm:text-3xl lg:text-right">
              From pixels
              <br />
              <span
                style="background: linear-gradient(to bottom right, rgb(84, 218, 244), rgb(84, 94, 182)) padding-box text;"
                class="bg-clip-text text-transparent"
              >
                to worlds.
              </span>
            </p>
          </div>

          <div class="mx-auto flex w-full max-w-xl flex-col gap-1">
            <p class="mb-2 flex items-center gap-2 text-xl font-bold">
              <Scale />
              Rules
            </p>
            <Accordion class="lum-bg-transparent rounded-lum-2 w-full">
              <span q:slot="label">1. Inappropriate content</span>
              <p>
                The following content is not allowed and may result in a ban:
              </p>
              <ul class="text-lum-text-secondary list-inside list-disc">
                <li>
                  Explicit sexual content (genitalia, sexual acts, sexual
                  fluids)
                </li>
                <li>
                  Sexualization of minors or fictitious characters with
                  child-like visual traits, regardless of their fictional age or
                  lore
                </li>
                <li>Hate speech, extreme slurs, symbols of hate</li>
                <li>Doxxing or sharing of personal information of others</li>
              </ul>
            </Accordion>
            <Accordion class="lum-bg-transparent rounded-lum-2 w-full">
              <span q:slot="label">2. Griefing</span>
              <p>
                Griefing or any form of harassment towards other players is
                strictly prohibited. for example:
              </p>
              <ul class="text-lum-text-secondary list-inside list-disc">
                <li>Destruction of other players' builds</li>
                <li>Placing blocks that obstruct other players' builds</li>
              </ul>
            </Accordion>
            <Accordion class="lum-bg-transparent rounded-lum-2 w-full">
              <span q:slot="label">3. Automation</span>
              <p>
                The use of bots, macros, or any form of client-side automation
                is prohibited. This includes:
              </p>
              <ul class="text-lum-text-secondary list-inside list-disc">
                <li>Alt accounts</li>
                <li>Baritone</li>
                <li>Mineflayer</li>
              </ul>
              <p>
                Mods such as Litematica that are used for outlining builds are
                allowed.
              </p>
            </Accordion>
          </div>

          <div class="mx-auto my-4 flex flex-wrap justify-center gap-2 sm:my-6 sm:gap-4">
            <button
              class="lum-btn rounded-lum-2 sm:lum-btn-p-4 lum-grad-bg-gray-600 hover:lum-grad-bg-gray-700 p-3 text-white"
              onClick$={onOpenMap$}
            >
              <Map size={24} />
              Open Map
            </button>
            <button
              onClick$={() => {
                storeModalOpen.value = true;
              }}
              class="lum-btn rounded-lum-2 sm:lum-btn-p-4 lum-grad-bg-emerald-600 hover:lum-grad-bg-emerald-500 flex cursor-pointer items-center gap-2 p-3 font-bold text-white"
            >
              <ShoppingCart size={24} />
              Store
            </button>
          </div>

          <p class="text-lum-text-secondary text-center lg:text-left">
            Mineplace supports both Java and Bedrock Edition!
          </p>
          <SocialButtons />
        </div>
      </dialog>
    );
  }
);
