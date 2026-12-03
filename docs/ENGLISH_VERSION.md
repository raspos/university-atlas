# English version

2026-12-03 · ATLAS INDEX 2.0 BETA

- English entry: https://univ-atlas.databrew.co.kr/#/?lang=en
- The header switches between Korean and English while preserving the current route and university-type query. Internal navigation keeps the selected language.
- All 13 routes are covered: ranking, momentum, simulator, ranking gap, stability, method, university profiles, archive home, rankings archive, directory, comparison, history and agency methods. Menus, explanatory text, indicator units, chart labels, tooltips and CSV display labels are localized.
- All 153 evaluated universities use English names already present in the linked identity/search data. A small number of excluded institutions without a linked English record use display translations or romanizations. These labels do not create or change institution identity matches.
- Main ranking and data-coverage searches accept Korean and English names, including after a language change.
- Canonical public JSON, model inputs, weights, scores and rank calculations are unchanged. The English glossary is a presentation layer and makes no network translation calls at runtime.
- `web/src/lib/i18n.tsx` owns locale state and navigation. `en.json` contains the English catalog. Existing Korean text remains the fallback. Add a catalog entry when adding interface copy, and verify new institution names against the identity data after a data refresh.
- Validation: 11 frontend tests, including preservation of numbers and interpolation placeholders; 13 routes at 390px and 1280px in each language; 360px main view; bilingual search, language/type persistence, 18-indicator evidence, simulator and coverage filters. No page errors or document-width overflow.
- The app retains its existing hash routing. Language-specific metadata updates in the browser; this change does not add server-rendered language pages.
