# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Use GitHub's
[private vulnerability reporting](https://docs.github.com/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
on this repository ("Security" tab, "Report a vulnerability"). We aim to acknowledge reports
within 72 hours. Never include real API keys in a report.

Only the latest release on `main` receives security fixes.

## Architecture in one paragraph

OutbreakLens is a static site with no backend. Browsers fetch public, aggregate CDC data from
`data.cdc.gov` directly. There are no accounts, cookies, analytics or user data. The only secret a
user can enter is their own AI provider key.

## How API keys are handled (BYOK)

| Step          | What happens                                                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Device key    | On first save, the browser generates a random AES-GCM 256-bit key with Web Crypto, **non-extractable**, stored as a `CryptoKey` in IndexedDB (`outbreaklens` database). |
| Saving a key  | The API key is encrypted with a fresh 96-bit IV. Only `{iv, ciphertext}` is written to localStorage (`outbreaklens.apiKeys.v1`).                                        |
| Using a key   | Decrypted in memory only for a request, then sent **directly from the browser to the chosen provider** (Anthropic, OpenAI, Google, OpenRouter).                         |
| Removing keys | "Remove key" deletes one ciphertext; "Delete all keys" also destroys the device key, so any copied ciphertext becomes unreadable.                                       |
| What is sent  | Only aggregate public numbers for the place being viewed. There is no personal data in the app.                                                                         |

### What this protects against, and what it does not

- Keys never reach OutbreakLens infrastructure (there is none).
- Copying localStorage alone does not reveal keys.
- The Content-Security-Policy in `render.yaml` limits `connect-src` to `data.cdc.gov` and the four
  provider APIs, reducing the impact of injected scripts. `/settings/` cannot be framed.
- Malicious code running on the OutbreakLens origin (a compromised dependency or a browser
  extension with page access) could use the device key exactly as the app does. Encryption at rest
  is defence in depth, not a sandbox. Prefer keys with spend limits and revoke unused keys.

## Embeds

The `<outbreak-lens>` widget and `/widget/` iframe set no cookies, make credential-less requests
only to the OutbreakLens site and `data.cdc.gov`, render all text escaped inside Shadow DOM, and
never dispatch events or `postMessage` to the host page. `/embed/*` and `/data/*` are served with
`Access-Control-Allow-Origin: *` because they contain only public data.

## GitHub Actions

The weekly workflow reads `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` from repository secrets, sends
only aggregate CDC data to the provider, and commits only `public/data/`. AI text that fails the
wording checks is discarded.

## Donation addresses

The only official donation addresses are those on the site's `/support` page and in this
repository; a unit test pins them. Forks can change both, so always check the source.
