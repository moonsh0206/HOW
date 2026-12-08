# Hero Match social covers

1200×630 PNGs authored from scripts/social/hero-match-cover.html and the existing HOW header logo. No Blizzard character artwork, press-kit photograph, user result, or third-party scene is embedded. Existing HOW logo attribution/rights remain unchanged; this note does not grant rights to Overwatch trademarks.

Regenerate with Node and a separately installed Playwright module:
node scripts/render-hero-match-social-cover.js ../node_modules/.cache/how-mobile-qa/node_modules/playwright

Chrome path can be overridden using CHROME_PATH. The optional authoring tool is not a production build dependency. Review all three rendered covers after regeneration (system font fallbacks can differ).
