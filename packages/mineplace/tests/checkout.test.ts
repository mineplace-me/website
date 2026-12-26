import { afterEach, expect, it, vi } from 'vite-plus/test';
import { createCheckout } from '../src/checkout';

const checkout = 'https://checkout.tebex.io/test';
const basket = { data: { ident: 'basket', links: { checkout } } };
const store = { token: 'public-store', key: 'test-key', ip: '192.0.2.5' };
const submit = () => createCheckout('Alex', 'pkg_12_456', store);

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
  const [createUrl, create] = request.mock.calls[0];
  expect(createUrl).toBe(
    'https://headless.tebex.io/api/accounts/public-store/baskets'
  );
  expect(new Headers(create?.headers).get('Authorization')).toBe(
    'Basic ' + btoa('public-store:test-key')
  );
  expect(await new Response(create?.body).json()).toMatchObject({
    username: 'Alex',
    ip_address: store.ip,
  });
  const [url, options] = request.mock.calls[3];
  expect(url).toBe('https://headless.tebex.io/api/baskets/basket/packages');
  expect(new Headers(options?.headers).has('Authorization')).toBe(false);
  expect(options?.body).toBe(
    JSON.stringify({ package_id: 'pkg_12_456', quantity: 1 })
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
