# Performance optimization: 14 October 2026

This pass preserves the existing appearance, loading states, routing, Graph
responses, motion libraries, animation timing, and interaction code.

## Audit and priorities

1. Every Graph collection/page independently resolved the same HTTP request's
   JWT, account, tenant permissions, and Microsoft access token. Parallel
   collectors could also renew the same refresh token simultaneously.
2. Seven custom fonts were delivered as uncompressed TTF/OTF assets, without
   long-lived versioned caching.
3. The dashboard's gzip-compressed initial JS assets total about 380 KB. Charts
   and specialized workspaces share the dashboard route. Further splitting
   requires careful loading and entrance-animation coordination and is a
   separate candidate for profiling.
4. The authentication video is 28.6 MB, but its metadata already precedes its
   media stream. Its pixels, playback, format, and size were retained.

## Changes and measurements

| Metric | Before | After |
| --- | ---: | ---: |
| Seven custom font assets | 526,464 bytes | 210,848 bytes |
| Account lookups in a 24-collector HTTP request | 24 | 1 |
| Tenant lookups in that request | 24 | 1 |
| Concurrent cold token renewals in that request | 24 | 1 |
| Graph data requests in that request | 24 | 24 |
| Dashboard initial JS assets, gzip | 379,681 bytes | 379,755 bytes |

Fonts are 60% smaller. Glyph maps, outlines, glyph order, spacing metrics,
hinting, variable-font axes, and relevant tables were checked against the
originals. No subsetting or quality reduction was applied. Original fonts are
retained for PDF export and email references. Generated URLs contain the source
font's SHA-256 prefix and serve with a one-year immutable cache header, verified
against the production-mode local server.

Account/tenant lookup results use a request-keyed WeakMap, so a different HTTP
request always performs its own authorization. Token renewal shares only
concurrent work for the same tenant and consent version; successes and failures
release their entries. Database queries now select only the fields they use,
including tenant access assignments; password hashes and unrelated tenant
metadata are not loaded by Graph context resolution.

The collector figures are measured with synthetic requests against the actual
Graph client, with mocked database/token/network dependencies. They measure
redundant work, not production latency. Single-run synthetic wall times were
68.14 ms before and 88.84 ms after, and are inconclusive: no response-time gain
is claimed. No initial JavaScript-size reduction is claimed.

## Verification

- Production-mode before/after screenshots: Executive Summary, Compliance
  Report, risk details, and authentication. Light/dark and 390, 768, 1366, and
  1440 pixel widths were covered across the representative screens.
- Compliance desktop/mobile and risk-detail snapshots were pixel-identical
  after excluding generated refresh timestamps. Authentication control and
  typography geometry matched at all four widths. Residual auth pixel
  differences occupied at most 0.0551% of a capture and were confined to the
  animated tagline; screenshots mask the moving video for deterministic layout
  comparisons. No blanket pixel-parity claim is made for moving content.
- Executive record navigation, detail drawers, permission recheck, PDF download,
  form input, password visibility, hover, responsive overflow, and video
  autoplay/mute/loop attributes passed browser checks.
- Animation, interaction, and component code was unchanged. Only font source
  URLs changed in the stylesheet; all other CSS declarations are unchanged.
- TypeScript, production build, and 49 tests passed. ESLint passed with zero
  errors and the existing 304 warnings from local skill scripts.

## Reproduction and remaining measurements

Regenerate fonts with `python -m pip install fonttools brotli`, followed by
`python scripts/optimize-fonts.py`. The script checks parity before publishing
the compressed file and updating its CSS URL.

Browser and benchmark artifacts are in `.codex-audit/`, excluded from the release
commit. Real Microsoft authorization and tenant latency were not exercised by
the mocked browser suite. Representative authenticated production sessions are
needed for meaningful LCP, INP, CLS, Graph latency, and interaction CPU profiles.
Those measurements should drive further JavaScript splitting and large-tenant
collector improvements.
