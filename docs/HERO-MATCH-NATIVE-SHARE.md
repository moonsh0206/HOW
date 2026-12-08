# Hero Match native sharing (2026-12-08)

## Confirmed cause and limits

Both the existing local controller and the currently public JS bundle implement `navigator.share()` first. The existing path contains no timer, network request, image generation or awaited operation before calling the native API. The confirmed copy-only path is the fallback: when `typeof navigator.share !== 'function'`, clicking Share previously immediately invoked clipboard.writeText. The public localized entry is HTTPS and HTTP 200, and its response has no Permissions-Policy header blocking web-share. Evidence: `.artifacts/native-share/public-inspection.json`.

We cannot conclude which capability or restriction affected the user's physical phone without inspecting that browser. An API-unavailable environment cannot be made to display the OS share sheet by JavaScript. Browser support, embedding policy and transient activation govern the API (https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share). No fake app-selection UI, custom URL scheme or new Kakao SDK was added.

## Implementation

- Both result buttons continue through the same delegated click handler and immediately call navigator.share on that click's synchronous stack. No UA sniffing or artificial delay.
- Pass localized title, hero, actual fit score, algorithm version and existing result URL. No tracking query added. Existing static OG covers remain unchanged.
- Unsupported: show localized copy/image-save choices, with no automatic clipboard write. Explicit Copy retains its existing behavior. The bottom area already contains these actions; the top uses its existing fallback menu.
- AbortError: canceled status, no clipboard access or automatic fallback action.
- Other native errors: existing failure message and alternatives/manual URL. No automatic clipboard write.
- Pending share locks both top and bottom buttons until settlement; result, DOM and scroll remain intact. No submit/API/algorithm changes.

Changed runtime files: `src/controllers/heroMatchController.js`, `src/i18n/heroMatch.js`. Regression tests: `tests/heroMatchView.test.js`. Existing uncommitted social-preview/logo changes were preserved.

## Validation boundary

Unit/controller tests verify synchronous call before click returns, in-flight duplicate blocking, both buttons, cancellation/failure/unsupported paths, explicit copying, version/score/link preservation and unchanged shared result identity in KO/EN/JA.

Browser tests use real Chrome click events and `navigator.userActivation.isActive`, with a stubbed native share implementation to observe payload and simulate success/cancel/failure. A stub does **not** prove that an operating-system share sheet opened. Mobile emulation does **not** test Android Chrome, Samsung Internet, iPhone Safari or Kakao's actual in-app implementation. Windows Edge and actual Windows native share UI are also unverified. Physical-device checks and public Kakao/Discord preview checks require the authorized deployed build and the corresponding devices/accounts. No public deployment was performed.

Physical-device checklist: open HTTPS link in each browser; tap top and bottom Share; choose an installed app; cancel without clipboard write; verify shared URL restores hero/score/version, no extra submission, preview cover, and preserved scroll. An unsupported in-app browser should offer explicit copy/image-save and can be opened in a supporting system browser.

| Environment | Verification status |
| --- | --- |
| Local Chrome desktop 1440px / mobile emulation 390px, KO/EN/JA | Automated click and stubbed API validation; see browser evidence |
| Android Chrome, physical device | Not tested |
| Samsung Internet, physical device | Not tested |
| iPhone Safari, physical device | Not tested |
| KakaoTalk in-app browser | Not tested |
| Desktop Chrome/Edge OS share sheet | Not tested; desktop Chrome automation is not an OS-sheet check |
| KakaoTalk cover preview after this change | Not tested publicly; static OG assets preserved |

Test files include `tests/heroMatchResultActions.test.js` (existing automatic-copy assertion updated to require explicit Copy) and `tests/heroMatchView.test.js` (new sync/lock/localization/cancel/failure/unsupported regressions). No recommendation, snapshot, aggregation or SEO code changes.

## Final results

- `npm test`: 582/582 passed, 0 failed/skipped.
- `npm run build`: exit 0, 666 localized static entries. Existing bundle-size advisory only.
- `npm run verify:pages`: passed, 40 references; social cover metadata/dimensions preserved.
- `git diff --check`: passed.
- Chrome real-click + stubbed share runs: 1440px and 390px × KO/EN/JA, all six passed. `navigator.userActivation.isActive` was true at both native calls; versioned URL retained; no tracking query; success/cancel/failure/unsupported behavior verified; scroll unchanged; no POST and no page errors. Actual Chrome exposed the API over the secure localhost context, but the OS dialog was deliberately stubbed for automated assertions.
- Evidence: `.artifacts/native-share/browser/results.json` and six `*-fallback.png` screenshots; automated logs in `.artifacts/native-share/{tests,build,pages}.log`.

No commit, push, deployment or remote data mutation performed. Real-phone OS share sheets and Kakao preview remain unverified.
