import { z } from '@qwik.dev/router';

const basketData = z.object({
  data: z.object({
    ident: z.string().min(1),
    links: z.object({ checkout: z.string().url() }),
  }),
});

export async function createCheckout(
  username: string,
  packageId: string,
  key: string
) {
  const endpoint = 'https://headless.tebex.io/api/baskets';
  const headers = {
    'X-Tebex-Secret': key,
    'Content-Type': 'application/json',
  };
  const signal = AbortSignal.timeout(15000);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      complete_url: 'https://mineplace.me/store/success',
      cancel_url: 'https://mineplace.me/store',
      custom: { username },
    }),
  });
  if (!response.ok) throw new Error('Failed to create basket');

  const { data } = basketData.parse(await response.json());
  const checkout = new URL(data.links.checkout);
  if (checkout.protocol !== 'https:') throw new Error('Invalid checkout link');

  const added = await fetch(
    `${endpoint}/${encodeURIComponent(data.ident)}/packages`,
    {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({ package_id: packageId, quantity: 1 }),
    }
  );
  if (!added.ok) throw new Error('Failed to add package to basket');
  return checkout.href;
}
