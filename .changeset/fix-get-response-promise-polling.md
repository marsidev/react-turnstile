---
"@marsidev/react-turnstile": patch
---

Stop `getResponsePromise()` from continuing to poll after it times out or after `<Turnstile>` unmounts, and reject pending waits on unmount.
