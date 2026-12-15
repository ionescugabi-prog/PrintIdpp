"""Compare the existing static preview and compiled Angular candidate over localhost."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import shutil
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "angular-preview/dist/printidoo-preview/browser"

def snapshot(page):
    return page.locator("#dynamic-fields [data-field]").evaluate_all("""elements => elements.map(el => ({
        key: el.dataset.field,
        type: el.tagName === 'SELECT' ? 'select' : el.type,
        value: el.type === 'checkbox' ? el.checked : el.value,
        label: el.parentElement.childNodes[0].textContent.trim(),
        min: el.getAttribute('min'),
        max: el.getAttribute('max'),
        step: el.getAttribute('step'),
        options: el.tagName === 'SELECT' ? [...el.options].map(o => [o.value, o.textContent.trim()]) : []
    }))""")

def compare_fields(old, new, context):
    a, b = snapshot(old), snapshot(new)
    assert a == b, (context, a, b)
    assert old.locator("#issues").inner_text() == new.locator("#issues").inner_text(), context
    assert old.locator("#summary").is_enabled() == new.locator("#summary").is_enabled(), context

with TemporaryDirectory() as directory:
    site = Path(directory)
    shutil.copytree(BUILD, site, dirs_exist_ok=True)
    (site / "legacy").mkdir()
    shutil.copyfile(ROOT / "preview/index.html", site / "legacy/index.html")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=directory))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            old, new = [browser.new_page(viewport={"width": 1440, "height": 900}) for _ in range(2)]
            errors = []
            for page, path in [(old, "/legacy/"), (new, "/")]:
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(base + path)
                expect(page.locator("[data-product]")).to_have_count(40)
                expect(page.locator("#categories button")).to_have_count(11)
            ids = old.locator("[data-product]").evaluate_all("els => els.map(el => el.dataset.product)")
            assert ids == new.locator("[data-product]").evaluate_all("els => els.map(el => el.dataset.product)")
            for locale in ["ro", "en"]:
                for page in [old, new]:
                    page.locator("#locale-" + locale).click()
                    expect(page.locator("html")).to_have_attribute("lang", locale)
                expect(new.locator("[data-product] strong")).to_have_text(old.locator("[data-product] strong").all_text_contents())
                for product in ids:
                    for page in [old, new]:
                        page.locator(f'[data-product="{product}"]').click()
                        expect(page.locator("#config")).to_be_visible()
                    expect(new.locator("#config-title")).to_have_text(old.locator("#config-title").inner_text())
                    compare_fields(old, new, (locale, product))
                print(f"PRINTIDOO_CATALOG_PARITY_{locale.upper()}=PASS ({len(ids)} products)", flush=True)
            for page in [old, new]:
                page.locator("#locale-ro").click()
                page.locator("#search").fill("carti de vizita")
                expect(page.locator("[data-product]")).to_have_count(1)
                page.locator('[data-product="business-card"]').click()
                expect(page.locator("#config-title")).to_have_text("Cărți de vizită")
                page.locator('[data-field="quantity"]').fill("750")
                page.locator("#locale-en").click()
                expect(page.locator("#config-title")).to_have_text("Business cards")
                expect(page.locator('[data-field="quantity"]')).to_have_value("750")
                page.locator('[data-field="quantity"]').fill("0")
                expect(page.locator("#summary")).to_be_disabled()
                page.locator('[data-field="quantity"]').fill("500")
                expect(page.locator("#summary")).to_be_enabled()
                page.locator("#summary").click()
                expect(page.locator("#draft-summary")).to_be_visible()
            expect(new.locator("#draft-summary dt")).to_have_text(old.locator("#draft-summary dt").all_text_contents())
            expect(new.locator("#draft-summary dd")).to_have_text(old.locator("#draft-summary dd").all_text_contents())
            for page in [old, new]:
                page.locator("#search").fill("")
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile horizontal overflow"
            assert not errors, errors
            browser.close()
            print("PRINTIDOO_ANGULAR_BROWSER_PARITY=PASS: 40 products x 2 languages, search, validation, summary, mobile")
    finally:
        server.shutdown()
        thread.join()
        server.server_close()
