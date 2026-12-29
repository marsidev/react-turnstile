# @marsidev/react-turnstile

## 1.8.0

### Minor Changes

- [#414](https://github.com/marsidev/react-turnstile/pull/414) [`52316bc`](https://github.com/marsidev/react-turnstile/commit/52316bc62c816422141eeb9e0ead5efd220f530c) Thanks [@marsidev](https://github.com/marsidev)! - Add `@marsidev/react-turnstile/server` subpath export with a zero-dependency `verifyTurnstileToken` helper for fail-closed server-side Siteverify validation (hostname, action, cData, token age, timeout, China region, and idempotency key support).

## 1.7.0

### Minor Changes

- [#388](https://github.com/marsidev/react-turnstile/pull/388) [`43d9407`](https://github.com/marsidev/react-turnstile/commit/43d94071913dc8f6136465fe029181826ee3246c) Thanks [@SukkaW](https://github.com/SukkaW)! - Add Mainland China support via `scriptOptions.region` (`"world" | "china"`, default `"world"`), exporting `CHINA_SCRIPT_URL` (`https://challenges.cloudflare-cn.com/turnstile/v0/api.js`) and `TurnstileRegion`, and recognizing the China script URL when checking for an existing or self-upgraded Turnstile script.

### Patch Changes

- [#391](https://github.com/marsidev/react-turnstile/pull/391) [`875de31`](https://github.com/marsidev/react-turnstile/commit/875de31b3d32f8457d8e8f8aa164b10c3c32ffdf) Thanks [@marsidev](https://github.com/marsidev)! - Stop `getResponsePromise()` from continuing to poll after it times out or after `<Turnstile>` unmounts, and reject pending waits on unmount.

## 1.6.4

### Patch Changes

- [#378](https://github.com/marsidev/react-turnstile/pull/378) [`2307d54`](https://github.com/marsidev/react-turnstile/commit/2307d5461cf77a3e12671c9948eb102bc873b3d2) Thanks [@wfatih](https://github.com/wfatih)! - Recognise the Turnstile script after Turnstile upgrades itself. On a long-lived page Turnstile replaces its own script element with one that has no id, so a widget mounted afterwards injected `api.js` a second time ("Turnstile already has been loaded") and its onload callback was never found. Any script loaded from `SCRIPT_URL` now counts as the Turnstile script.

## 1.6.3

### Patch Changes

- [#317](https://github.com/marsidev/react-turnstile/pull/317) [`2e22ba4`](https://github.com/marsidev/react-turnstile/commit/2e22ba435a45a567cab53dd78fe4203c2863cbc9) Thanks [@l0st0](https://github.com/l0st0)! - Keep the `onloadTurnstileCallback` global while the script loads when `scriptOptions.onError` is set, so `api.js` no longer warns that it cannot find the onload callback. The callback is now removed only if the script fails to load.

## 1.6.2

### Patch Changes

- [#330](https://github.com/marsidev/react-turnstile/pull/330) [`32a97e7`](https://github.com/marsidev/react-turnstile/commit/32a97e7aa5273096ecd7ee4d00cb71bdb4b18c99) Thanks [@marsidev](https://github.com/marsidev)! - Stop shipping the TanStack Intent agent skills (`skills/`) in the package. They duplicated the documentation and had drifted from it; the [docs](https://github.com/marsidev/react-turnstile/tree/main/docs) remain the reference. The runtime code is unchanged.

## 1.6.1

### Patch Changes

- [#269](https://github.com/marsidev/react-turnstile/pull/269) [`1d53766`](https://github.com/marsidev/react-turnstile/commit/1d53766d31ab7d93716c83512d4b3efc6a51b2dc) Thanks [@joaompneves](https://github.com/joaompneves)! - Report invalid render parameters through `onError`. Turnstile rejects invalid parameters (an empty `siteKey`, an unknown `theme`, a malformed `action`, ...) by throwing before the widget is created, which previously surfaced as an unhandled promise rejection and never reached `onError`. Those failures are now passed to `onError` (as the validation message) when it is provided, or logged with `console.error` otherwise, both when the widget renders on mount and when `render()` is called through the ref.

## 1.6.0

### Minor Changes

- [#254](https://github.com/marsidev/react-turnstile/pull/254) [`6896469`](https://github.com/marsidev/react-turnstile/commit/68964693075181847995320bbcde66c267c6ce17) Thanks [@marsidev](https://github.com/marsidev)! - Update server-side validation (siteverify) types to match the current Cloudflare docs: add a new `TurnstileServerValidationRequest` type, add `metadata.ephemeral_id` (Enterprise) to `TurnstileServerValidationResponse`, and mark the `invalid-widget-id` and `invalid-parsed-secret` error codes as no longer documented by Cloudflare (kept for backwards compatibility).

- [#257](https://github.com/marsidev/react-turnstile/pull/257) [`673a9e0`](https://github.com/marsidev/react-turnstile/commit/673a9e001beba77110f00bd737c03c2d4287c549) Thanks [@marsidev](https://github.com/marsidev)! - Add support for the `offlabel-show-privacy` and `offlabel-show-help` widget render parameters via the new `offlabelShowPrivacy` and `offlabelShowHelp` render options. They control whether unbranded (Offlabel, Enterprise only) widgets display the privacy and help links, and default to `true` like upstream Turnstile.

### Patch Changes

- [#256](https://github.com/marsidev/react-turnstile/pull/256) [`b7dac4b`](https://github.com/marsidev/react-turnstile/commit/b7dac4b6cfb60cd4a9b5c381ee67c9af9b576fe5) Thanks [@marsidev](https://github.com/marsidev)! - Sync JSDoc and types with the current Cloudflare Turnstile docs: fix the documented `retry-interval` default (8000 ms), document that `language` also accepts language-country codes (e.g. `en-US`), add the missing language codes (`bg`, `vi` and language-country variants) to `TurnstileLangCode`, document the client-side error code families on `onError`, and clarify that the `"invisible"` size is a library-only convention.

## 1.5.5

### Patch Changes

- [#246](https://github.com/marsidev/react-turnstile/pull/246) [`50ce83e`](https://github.com/marsidev/react-turnstile/commit/50ce83e0ee07f538b3e0545539372193f5d1c274) Thanks [@marsidev](https://github.com/marsidev)! - Harden the `execution: 'execute'` container lifecycle (follow-up to [#245](https://github.com/marsidev/react-turnstile/issues/245)): re-creating the widget (e.g. changing `options` after `execute()`) hides the container again instead of leaving a visible empty box, `reset()` re-hides it through the same rule, and an execute-mode widget with no `size` no longer occupies space before `execute()` is called.

- [#245](https://github.com/marsidev/react-turnstile/pull/245) [`6d25968`](https://github.com/marsidev/react-turnstile/commit/6d25968fec5edfa1b4148da6fbabaeabfd88b509) Thanks [@CatLover01](https://github.com/CatLover01)! - fix: show widget after calling `execute()` in execute mode (regression from [#229](https://github.com/marsidev/react-turnstile/issues/229))

  Previously, calling `execute()` re-applied the container style via `getContainerStyle()`, which returned the invisible style whenever `options.execution === "execute"`. The widget stayed hidden even after being executed. Now the container is made visible (per `size`/`appearance`) when `execute()` is called.

## 1.5.4

### Patch Changes

- [#229](https://github.com/marsidev/react-turnstile/pull/229) [`3d10c64`](https://github.com/marsidev/react-turnstile/commit/3d10c6423e56d96d918a05feb5805ddcc71f68cc) Thanks [@CatLover01](https://github.com/CatLover01)! - fix: respect widget size when appearance is interaction-only

  Previously, setting `appearance: "interaction-only"` would ignore the `size` prop and always use a hardcoded `fit-content` width. Now the container respects the chosen size (e.g. `flexible`, `compact`, `normal`) while still collapsing height for the smaller widget.

## 1.5.3

### Patch Changes

- [#167](https://github.com/marsidev/react-turnstile/pull/167) [`32ab55e`](https://github.com/marsidev/react-turnstile/commit/32ab55e71cfcbe90be4a07bb7c42e1c8c42810d5) Thanks [@marsidev](https://github.com/marsidev)! - Fix `nonce` from `scriptOptions` not being set on the injected `<script>` tag. The script was assigned via the `nonce` IDL property, which only writes the element's internal slot and never reflects to the `nonce` content attribute in real browsers. It is now set with `setAttribute`, so the attribute appears on the tag and CSP `nonce-...` allowlists work as expected.
