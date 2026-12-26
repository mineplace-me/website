import { afterEach, expect, it, vi } from 'vite-plus/test';
import { createCheckout } from '../src/checkout';

const checkout = 'https://checkout.tebex.io/test';
const basket = { data: { ident: 'basket', links: { checkout } } };
const submit = () => createCheckout('Alex', 'pkg_1', 'test-key');

afterEach(() => vi.unstubAllGlobals());

it('allows a fresh checkout after a failed package request', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(basket))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json(basket))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', request);

  await expect(submit()).rejects.toThrow('Failed to add package');
  expect(await submit()).toBe(checkout);
  const [url, options] = request.mock.calls[3];
  expect(url).toBe('https://headless.tebex.io/api/baskets/basket/packages');
  expect(options?.body).toBe(
    JSON.stringify({ package_id: 'pkg_1', quantity: 1 })
  );
  expect(options?.signal).toBeInstanceOf(AbortSignal);
  expect(options?.signal).not.toBe(request.mock.calls[0][1]?.signal);
});

it.each([
  new Response(null, { status: 500 }),
  new Response('not JSON'),
  Response.json({ data: { ident: 'basket' } }),
  Response.json({
    data: { ident: 'basket', links: { checkout: 'javascript:void(0)' } },
  }),
])(
  'stops before adding a package if the basket is unusable',
  async (response) => {
    const request = vi.fn().mockResolvedValueOnce(response);
    vi.stubGlobal('fetch', request);
    await expect(submit()).rejects.toThrow();
    expect(request).toHaveBeenCalledOnce();
  }
);
