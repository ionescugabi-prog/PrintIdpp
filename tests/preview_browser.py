"""Browser regression test for the published non-commercial preview."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

HTML = Path(__file__).resolve().parents[1] / "preview" / "index.html"

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_content(HTML.read_text(encoding="utf-8"))
    expect(page).to_have_title("PrintIdoo – Preview")
    expect(page.locator("[data-product]")).to_have_count(40)
    expect(page.locator("#categories button")).to_have_count(11)
    page.locator("#search").fill("carti de vizita")
    expect(page.locator("[data-product]")).to_have_count(1)
    page.locator("#search").fill("")
    page.locator('[data-product="business-card"]').click()
    quantity = page.locator('[data-field="quantity"]')
    expect(quantity).to_have_value("500")
    page.locator("#locale-en").click()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.locator("#config-title")).to_have_text("Business cards")
    expect(quantity).to_have_value("500")
    quantity.fill("0")
    expect(page.locator("#summary")).to_be_disabled()
    quantity.fill("500")
    expect(page.locator("#summary")).to_be_enabled()
    page.locator("#summary").click()
    expect(page.locator("#draft-summary")).to_be_visible()
    # Preliminary technological review is separate from configuration syntax.
    review = page.locator("#technology-review")
    expect(review).to_be_visible()
    expect(review).to_have_attribute("data-price-ready", "false")
    expect(review).to_contain_text("Automatic quoting is unavailable")
    page.locator('[data-product="poster"]').click()
    page.locator('[data-field="material"]').select_option("Cretată mată")
    page.locator('[data-field="widthMm"]').fill("330")
    page.locator('[data-field="heightMm"]').fill("600")
    page.locator('[data-field="grammage"]').fill("300")
    expect(review).to_contain_text("extended XLS")
    expect(review).to_contain_text("220 g/m²")
    page.locator('[data-field="grammage"]').fill("200")
    expect(review).not_to_contain_text("220 g/m²")
    page.locator('[data-field="widthMm"]').fill("400")
    expect(review).to_contain_text("both orientations")
    page.locator("#locale-ro").click()
    expect(review).to_contain_text("Verificare tehnologică înainte de ofertare")
    expect(review).to_have_attribute("data-price-ready", "false")
    expect(page.locator("#summary")).to_be_enabled()
    page.locator("#summary").click()
    expect(page.locator("#draft-summary")).to_be_visible()
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile horizontal overflow"
    assert not errors, errors
    browser.close()
    print("PRINTIDOO_PREVIEW_BROWSER=PASS")
