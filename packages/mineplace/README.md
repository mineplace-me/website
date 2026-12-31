## Bun Server

This app has a minimal [Bun server](https://bun.sh/docs/api/http) implementation. After running a full build, you can preview the build using the command:

```
bun run serve
```

Then visit [http://localhost:3000/](http://localhost:3000/)

## Store checkout

Set `TEBEX_PUBLIC_TOKEN` and `TEBEX_HEADLESS_KEY` (private key) on the server.
Map the six catalog entries to their Tebex package identifiers with `TEBEX_PKG_1` through `TEBEX_PKG_6`.
Checkout stays offline for any package without a mapping.

[Tebex basket creation](https://docs.tebex.io/developers/headless-api/guides/baskets/create-a-basket) requires the Minecraft username and customer IP address.
The Bun adapter uses the direct connection address. Behind a reverse proxy, configure trusted client IP handling before enabling checkout.
