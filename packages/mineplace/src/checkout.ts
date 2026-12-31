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
  store: { token: string; key: string; ip: string }
) {
  const api = 'https://headless.tebex.io/api';
  const endpoint = `${api}/accounts/${encodeURIComponent(store.token)}/baskets`;
  const signal = AbortSignal.timeout(15000);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${store.token}:${store.key}`)}`,
      'Content-Type': 'application/json',
    },
    signal,
    body: JSON.stringify({
      username,
      ip_address: store.ip,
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
    `${api}/baskets/${encodeURIComponent(data.ident)}/packages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ package_id: packageId, quantity: 1 }),
    }
  );
  if (!added.ok) throw new Error('Failed to add package to basket');
  return checkout.href;
}
