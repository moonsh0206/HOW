# Hero Match social preview

## Cause and implementation (2026-12-08)

Read-only inspection of the public Korean entry returned HTTP 200 text/html but contained no Open Graph/Twitter tags. Both the slash and non-slash URLs were checked; Pages redirects the latter to the former. Evidence: `.artifacts/hero-match-social/live-*.html` and `.json`.

The existing share service already emits `/HOW/{ko|en|ja}/find-your-hero#/find-your-hero/result/{code}`. HTTP crawlers receive the localized static entry, not the fragment. The static page renderer now adds localized Hero Match metadata at build time, including absolute HTTPS image URLs, 1200×630 PNG dimensions, alt text, website type, locale and Twitter large-image tags. Canonical and og:url use the existing canonical path convention. Other routes retain their existing SEO. No runtime metadata mutation is required.

Existing result codes and algorithm versions are unchanged. Old root-fragment links remain functional, but their root HTML cannot provide a route-specific preview; newly generated localized links use the dedicated entry. No result submissions, recommendation logic, country aggregation, result video policy or image-download implementation were changed.

## Covers and rights

The start screen uses Blizzard press-kit art whose separate redistribution permission was not established in the repository. The social covers therefore reuse only the existing HOW logo and self-authored navy/orange/blue graphics and localized typography. No game-scene or character art is embedded. All covers are 1200×630 PNGs with 66–72px horizontal safe margins. Source: `scripts/social/hero-match-cover.html`; optional local Chrome/Playwright raster authoring: `scripts/render-hero-match-social-cover.js`. Production builds only copy the committed PNG assets; no browser dependency was added.

Public target images after authorized deployment:
- https://moonsh0206.github.io/HOW/assets/hero-match/social/cover-ko.png
- https://moonsh0206.github.io/HOW/assets/hero-match/social/cover-en.png
- https://moonsh0206.github.io/HOW/assets/hero-match/social/cover-ja.png

## Verification

The Pages verifier checks all three built initial HTML documents against the metadata definitions, validates the PNG signatures and exact dimensions, and includes the images and localized entries in optional localhost HTTP/MIME verification. Unit tests cover all languages, root/project/renamed base paths, idempotent metadata application, safe origin validation and image files.

Public deployment was not performed. Public image availability and actual KakaoTalk/Discord preview rendering remain unverified. After authorized deployment, check the public initial HTML and images, then use the Kakao sharing debugger (https://developers.kakao.com/tool/debugger/sharing) if an older preview is cached. Platform cropping, caching and rendering are platform-controlled; local metadata checks alone do not prove an actual social preview.

Open Graph reference: https://ogp.me/

## Shared-entry logo follow-up

The original intro eligibility was limited to a fresh dashboard entry, and its reveal/focus targets were hardcoded to the dashboard. Hero Match start/result links (localized or legacy root-fragment) now reuse the same SVG deployment, hold, header landing and reveal on a new document navigation, even when the dashboard intro was already seen in that session. The route remains intact. Reload/back-forward/reduced-motion skip the motion; internal SPA navigation does not recreate the intro instance. Reveal/focus now target the actual Hero Match page. Skip, interruption, watchdog and cleanup policies remain in place. No ultimate video or result submission is triggered by the logo.

## Changed files

- `scripts/hero-match-social.js`: shared localized metadata definitions and idempotent static head writer.
- `scripts/render-localized-pages.js`: apply only to Hero Match entries.
- `scripts/verify-pages.js`: static metadata, PNG dimensions and optional HTTP/MIME checks.
- `scripts/social/hero-match-cover.html`, `scripts/render-hero-match-social-cover.js`: editable cover source and optional raster authoring tool.
- `public/assets/hero-match/social/cover-{ko,en,ja}.png`, `NOTICE.md`: self-authored common covers and provenance.
- `src/controllers/brandIntro.js`, `src/styles/brandIntro.css`: shared-entry eligibility and correct page reveal/focus target.
- `tests/heroMatchSocial.test.js`, `tests/brandIntro.test.js`: metadata/base/image and shared-entry intro regressions.
- This report.

## Browser evidence

`.artifacts/hero-match-social/browser/` contains KO desktop and EN/JA mobile result screenshots, six downloaded result PNGs, and `results.json`: all 3 languages × both result versions restored, expected scores 72.0% (v1.0) / 68.4% (v1.1), no POST and no video, no page errors. These browser requests use saved upstream API fixtures; social HTML and PNGs are the real local production build. `.artifacts/hero-match-social/pages-http.log` records real local HTTP 200 and correct MIME checks for all 40 Pages assets/references. Initial head values and unrelated-route isolation are recorded in `initial-html.json`.

Final automated test run: **580 passed, 0 failed, 0 skipped** (includes 4 social metadata tests and 2 shared-entry intro tests). Production build creates 666 localized entry pages. No remote deployment, commit, push, workflow or data collection was performed. Existing Vite large-chunk warning remains; no new runtime library was added.

Final logo browser check: 1440px PC and 390px mobile both displayed the SVG deployment and completed header landing before showing the preserved result. Reload did not replay the intro. Both recorded zero result POSTs, zero ultimate videos and zero page errors. Three chronological screenshots per viewport and `intro-results.json` are under the same browser evidence folder. Reduced-motion behavior was verified through the eligibility regressions and the earlier KO/EN/JA browser restore runs (static header, no intro).

Final build exit code 0; `npm run verify:pages` passed (40 local references); `git diff --check` passed. HTTP/MIME verification passed using the local static server. Only the existing Vite bundle-size advisory remains.
