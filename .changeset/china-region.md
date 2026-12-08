---
"@marsidev/react-turnstile": minor
---

Add Mainland China support via `scriptOptions.region` (`"world" | "china"`, default `"world"`), exporting `CHINA_SCRIPT_URL` (`https://challenges.cloudflare-cn.com/turnstile/v0/api.js`) and `TurnstileRegion`, and recognizing the China script URL when checking for an existing or self-upgraded Turnstile script.
