# PRINT.ANG.01 — isolated Angular storefront candidate

Uses the Angular 22.2 / TypeScript 6 workspace baseline of the existing Kobol platform. Standalone components, strict templates, signals and router. The public legacy preview remains the single source for the demo catalog, translations, validation and styles; generated modules are derived during build. No private platform code or credentials are copied. The candidate contains no live commercial integration.

Run with a supported Node version: `npm install`, `npm run test:model`, `npm run build` inside this directory. Dependencies use the existing platform version ranges; a committed lockfile is required before promotion. CI builds only the candidate; Render still publishes `preview/`. No replacement of live preview until build and browser parity are verified. Next: lockfile and Angular browser parity; then approved shared API adapters.
