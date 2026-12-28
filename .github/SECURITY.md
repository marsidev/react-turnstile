# Security Policy

## Supported Versions

Only the latest minor release of `@marsidev/react-turnstile` receives security fixes.

| Version | Supported |
| ------- | --------- |
| 1.x (latest) | Yes |
| < 1.x | No |

## Reporting a Vulnerability

We take security vulnerabilities seriously. If you discover a security issue in `@marsidev/react-turnstile`:

1. Use [GitHub Private Vulnerability Reporting](https://github.com/marsidev/react-turnstile/security/advisories/new) (preferred), or
2. Email `marsiglia.business@gmail.com` with steps to reproduce and any relevant impact details.

Please avoid opening a public issue for undisclosed vulnerabilities. You can expect an initial acknowledgment within 72 hours, and we will coordinate disclosure and credit once a fix is ready.

## Package Integrity

Releases are published automatically from GitHub Actions using npm OIDC trusted publishing with provenance attestations, which can be verified with `npm audit signatures`.
