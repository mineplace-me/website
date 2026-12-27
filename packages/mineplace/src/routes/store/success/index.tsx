import { component$ } from '@qwik.dev/core';
import Sparkles from 'lucide-icons-qwik/icons/Sparkles';
import SiDiscord from 'simple-icons-qwik/icons/SiDiscord';
import { generateHead } from '~/root';

export default component$(() => (
  <main class="flex min-h-dvh items-center justify-center p-4">
    <section class="lum-card rounded-lum mx-auto max-w-md flex-col items-center gap-5 p-8 text-center">
      <Sparkles size={48} class="text-emerald-400" />
      <h1 class="text-3xl font-bold">Back from checkout</h1>
      <p class="text-lum-text-secondary">
        Join Mineplace to check your Dust balance. If you need help with an
        order, contact the team on Discord.
      </p>
      <a
        href="/"
        class="lum-btn rounded-lum-2 lum-bg-emerald-600 w-full justify-center font-bold"
      >
        Back to Mineplace
      </a>
      <a
        href="https://discord.gg/nmgtX5z"
        class="lum-btn rounded-lum-2 w-full justify-center"
      >
        <SiDiscord size={20} />
        Get help on Discord
      </a>
    </section>
  </main>
));

export const head = generateHead({
  title: 'Back from checkout | Mineplace',
  description: 'Return to Mineplace or get help with your order.',
  head: { meta: [{ name: 'robots', content: 'noindex' }] },
});
