<div align="center">
  <h1>React Turnstile</h1>
  <img src="https://raw.githubusercontent.com/marsidev/react-turnstile/main/preview.png" width="300" alt="Cloudflare Turnstile widget" />
  <p>Zero-dependency Cloudflare Turnstile component for React 17/18/19, Next.js, TanStack Start, and SSR frameworks.</p>
  <p><em>Listed in <a href="https://developers.cloudflare.com/turnstile/community-resources/">Cloudflare's official Turnstile community resources</a>.</em></p>

  <p>
    <a href="https://www.npmjs.com/package/@marsidev/react-turnstile">
      <img src="https://img.shields.io/npm/v/%40marsidev%2Freact-turnstile?style=flat-square&color=f58d1a" alt="npm version" />
    </a>
    <a href="https://www.npmjs.com/package/@marsidev/react-turnstile">
      <img src="https://img.shields.io/npm/dm/%40marsidev%2Freact-turnstile?style=flat-square&color=f58d1a" alt="npm monthly downloads" />
    </a>
    <a href="https://bundlephobia.com/package/@marsidev/react-turnstile">
      <img src="https://img.shields.io/bundlephobia/minzip/%40marsidev%2Freact-turnstile?style=flat-square&color=f58d1a" alt="minzipped size" />
    </a>
    <a href="https://socket.dev/npm/package/@marsidev/react-turnstile">
      <img src="https://badge.socket.dev/npm/package/@marsidev/react-turnstile" alt="Socket Score" />
    </a>
    <a href="https://github.com/marsidev/react-turnstile/stargazers">
      <img src="https://img.shields.io/github/stars/marsidev/react-turnstile?style=flat-square&color=f58d1a" alt="GitHub stars" />
    </a>
    <a href="https://github.com/marsidev/react-turnstile/blob/main/LICENSE">
      <img src="https://img.shields.io/npm/l/%40marsidev%2Freact-turnstile?style=flat-square&color=f58d1a" alt="MIT license" />
    </a>
  </p>

  <h3>
    <a href="https://turnstile.marsidev.com/docs">📖 Read the docs →</a>
    &nbsp;&nbsp;
    <a href="https://turnstile.marsidev.com/">🕹️ Try the playground →</a>
    &nbsp;&nbsp;
    <a href="https://turnstile.marsidev.com/llms.txt">🤖 llms.txt →</a>
  </h3>
</div>

## Features

* **Zero runtime dependencies** - Only `react` and `react-dom` peer dependencies (`17`, `18`, and `19`)
* **Privacy-first** - No user tracking, no cookies, GDPR-friendly by design
* **Lightweight** - Tiny ESM bundle with `"sideEffects": false` for clean tree-shaking
* **Automatic script loading** - Single shared script injection across multiple widgets, or opt into manual script loading
* **All widget modes & sizes** - `normal`, `compact`, `flexible`, and `invisible`
* **Imperative ref API** - `reset()`, `execute()`, `getResponse()`, `getResponsePromise()`, `isExpired()`, `render()`, `remove()`
* **SSR & App Router ready** - Ships with `'use client'` banner for Next.js, TanStack Start, Remix, and React Router
* **End-to-end validation** - Optional `@marsidev/react-turnstile/server` subpath with a zero-dependency `verifyTurnstileToken` helper
* **TypeScript & supply-chain security** - Full upstream Turnstile types and npm OIDC provenance attestations

## Getting started

1. [Follow these steps](https://developers.cloudflare.com/turnstile/get-started/) to obtain a free site key and secret key from Cloudflare.
2. Install `@marsidev/react-turnstile` into your React project:

```bash
npm i @marsidev/react-turnstile
```

## Usage

### Basic

```tsx
import { Turnstile } from '@marsidev/react-turnstile'

function Widget() {
  return <Turnstile siteKey="1x00000000000000000000AA" />
}
```

### With form and imperative API

```tsx
import { useRef } from 'react'
import { Turnstile } from '@marsidev/react-turnstile'
import type { TurnstileInstance } from '@marsidev/react-turnstile'

function LoginForm() {
  const turnstileRef = useRef<TurnstileInstance | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const token = turnstileRef.current?.getResponse()
    // Send token along with your form data to your server...
    turnstileRef.current?.reset() // Tokens are single-use; reset after submission
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="email" placeholder="Email" />
      <input type="password" placeholder="Password" />
      <Turnstile
        ref={turnstileRef}
        siteKey="1x00000000000000000000AA"
        options={{ action: 'login' }}
      />
      <button type="submit">Login</button>
    </form>
  )
}
```

### Server-side token validation

Always verify the token on your server inside the protected handler before performing the action. You can use the built-in zero-dependency `@marsidev/react-turnstile/server` helper (works in Node, Cloudflare Workers, Next.js, TanStack Start, Bun, and Deno):

```ts
import { verifyTurnstileToken } from '@marsidev/react-turnstile/server'

const result = await verifyTurnstileToken({
  secretKey: process.env.TURNSTILE_SECRET_KEY!,
  token,
  expectedAction: 'login',
  allowedHostnames: ['example.com'],
})

if (!result.ok) {
  // result.reason: "siteverify-rejected" | "hostname-mismatch" | "action-mismatch" | "timeout" | ...
  return Response.json({ success: false }, { status: 403 })
}
```

See the full [server validation guide](https://turnstile.marsidev.com/docs/validating-a-token) and [interactive playground](https://turnstile.marsidev.com/) for complete Next.js, TanStack Start, and raw `fetch` examples.

## Why `@marsidev/react-turnstile`?

| Capability | `@marsidev/react-turnstile` | Vanilla Turnstile script | `react-google-recaptcha` |
| --- | --- | --- | --- |
| Privacy-first (no Google cookies) | Yes | Yes | No |
| Zero runtime dependencies | Yes | Yes | No |
| Modern hooks & React 17 / 18 / 19 StrictMode | Yes | Manual cleanup | Class component (no built-in types) |
| SSR, Next.js & TanStack Start (`'use client'`) | Built-in | Manual guard | No `'use client'` |
| Single shared script across widgets | Automatic | Manual singleton | Automatic (via `react-async-script`) |
| Typed imperative ref + `getResponsePromise()` | Built-in | Manual `window.turnstile` | Partial |
| npm OIDC provenance attestations | Yes | N/A | No |

## AI / LLM Documentation

Using Claude, Cursor, Codex, or another coding assistant? Point it to the Markdown docs index:

- Concise index: [`https://turnstile.marsidev.com/llms.txt`](https://turnstile.marsidev.com/llms.txt)
- Full reference: [`https://turnstile.marsidev.com/llms-full.txt`](https://turnstile.marsidev.com/llms-full.txt)
- Per-page Markdown: append `.md` to any docs page (for example, [`https://turnstile.marsidev.com/docs/validating-a-token.md`](https://turnstile.marsidev.com/docs/validating-a-token.md))

## Star History

<a href="https://www.star-history.com/?type=date&repos=marsidev%2Freact-turnstile">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=marsidev/react-turnstile&type=date&theme=dark&legend=top-left&sealed_token=KQdjIGHECVHvmhDa4RwnH3fMkCaF_n21hbERbJPn3mr2iN2BTUntMVwDF0vgTrLcZBAZVsk7PrQJLzvv9S7Sfr6mWDUf3EIQqf8po7tzK1x8CtUsb-_L9y9awseOecUW_cpT-eaNROn_eH-xOzh7TEQDjpj-5oQTttxF9aUCdGvBnhk7VdMKkBIn-73z" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=marsidev/react-turnstile&type=date&legend=top-left&sealed_token=KQdjIGHECVHvmhDa4RwnH3fMkCaF_n21hbERbJPn3mr2iN2BTUntMVwDF0vgTrLcZBAZVsk7PrQJLzvv9S7Sfr6mWDUf3EIQqf8po7tzK1x8CtUsb-_L9y9awseOecUW_cpT-eaNROn_eH-xOzh7TEQDjpj-5oQTttxF9aUCdGvBnhk7VdMKkBIn-73z" />
    <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=marsidev/react-turnstile&type=date&legend=top-left&sealed_token=KQdjIGHECVHvmhDa4RwnH3fMkCaF_n21hbERbJPn3mr2iN2BTUntMVwDF0vgTrLcZBAZVsk7PrQJLzvv9S7Sfr6mWDUf3EIQqf8po7tzK1x8CtUsb-_L9y9awseOecUW_cpT-eaNROn_eH-xOzh7TEQDjpj-5oQTttxF9aUCdGvBnhk7VdMKkBIn-73z" />
  </picture>
</a>

## Contributing

Any contributions are greatly appreciated. If you have a suggestion that would make this project better, please fork the repo and create a Pull Request. You can also [open an issue](https://github.com/marsidev/react-turnstile/issues/new).

## Development

* [Fork](https://github.com/marsidev/react-turnstile/fork) or clone this repository.
* Install dependencies with `pnpm install`.
* Run `pnpm dev` to start both the library (with HMR) and the Next.js demo app concurrently, or `pnpm site:dev` for the docs and interactive playground.

For reference, the project structure is as follows:

```
.
├── packages/lib/    # Library source code (@marsidev/react-turnstile)
├── site/            # Documentation & interactive playground (turnstile.marsidev.com)
├── demos/nextjs/    # Next.js demo app (used by Playwright E2E tests)
└── docs/            # Documentation (MDX)
```

## Support

If you find this library useful, consider starring the repository or buying me a coffee:

<a href='https://ko-fi.com/marsidev' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi2.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Contributors

<a href="https://github.com/marsidev/react-turnstile/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=marsidev/react-turnstile" alt="Contributors" />
</a>

## License

Published under the [MIT License](./LICENSE).
