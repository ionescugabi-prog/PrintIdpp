# PrintIdoo — customer preview

Public, non-commercial demonstration of the PrintIdoo storefront by Kobol Design.

- Preview: https://printidoo-shop-preview.onrender.com
- Static entry point: `preview/index.html`.
- Romanian and English, 40 product entries, configuration drafts, search and mobile layout.
- No real pricing, payments, orders, stock reservations, customer data collection or production allocation.
- The private shared platform remains the source of truth for commercial services and administration. Do not copy its private implementation or credentials into this public repository.
- Angular storefront integration is not completed by this static preview.

## Regression check

```sh
python -m pip install playwright==1.58.0
python -m playwright install chromium
python tests/preview_browser.py
```

The check loads the local preview in Chromium; it does not certify the live URL or a commercial checkout.
