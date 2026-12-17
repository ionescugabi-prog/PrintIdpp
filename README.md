# PrintIdoo — customer preview

Public, non-commercial demonstration of the PrintIdoo storefront by Kobol Design.

- Preview: https://printidoo-shop-preview.onrender.com
- Static entry point: `preview/index.html`.
- Romanian and English, 40 product entries, configuration drafts, search and mobile layout.
- No real pricing, payments, orders, stock reservations, customer data collection or production allocation.
- The private shared platform remains the source of truth for commercial services and administration. Do not copy its private implementation or credentials into this public repository.
- Angular storefront integration is not completed by this static preview.
- Local PDF selection: maximum 20 MB, extension and bounded header/end-marker checks only. No upload, file persistence, PDF parsing or production approval. The full private preflight service is not connected; dimensions, bleed, fonts, effective DPI, colors and PDF/X remain unverified in the browser. Configuration changes invalidate the selection; language changes preserve it.

- Local PDF templates: actual-size vector guide and blank master with explicit TrimBox/BleedBox, generated in-browser. Demonstration assumptions only: 2 mm bleed and 3 mm safety inset, including each equal fold panel. Bound documents receive a single-page master, not imposed artwork. Assembly, rounded corners, microperforation and unpositioned creases require separate technical geometry. The guide PDF must not be sent to press. No synchronization with private commercial policy yet.

## Regression check

```sh
python -m pip install playwright==1.58.0
python -m playwright install chromium
python tests/preview_browser.py
```

The check loads the local preview in Chromium; it does not certify the live URL or a commercial checkout.
