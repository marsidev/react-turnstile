---
"@marsidev/react-turnstile": patch
---

Recognise the Turnstile script after Turnstile upgrades itself. On a long-lived page Turnstile replaces its own script element with one that has no id, so a widget mounted afterwards injected `api.js` a second time ("Turnstile already has been loaded") and its onload callback was never found. Any script loaded from `SCRIPT_URL` now counts as the Turnstile script.
