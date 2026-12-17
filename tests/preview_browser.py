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
    # Local PDF markers only; never imply that preflight or production passed.
    pdf_input = page.locator("#artwork-pdf")
    result = page.locator("#artwork-result")
    expect(result).to_have_attribute("data-status", "empty")
    pdf_input.set_input_files({"name":"wrong.txt","mimeType":"text/plain","buffer":b"test"})
    expect(result).to_have_attribute("data-status", "extension")
    pdf_input.set_input_files({"name":"bad.pdf","mimeType":"application/pdf","buffer":b"not a PDF"})
    expect(result).to_have_attribute("data-status", "header")
    pdf_input.set_input_files({"name":"truncated.pdf","mimeType":"application/pdf","buffer":b"%PDF-1.7\npartial"})
    expect(result).to_have_attribute("data-status", "tail")
    pdf_input.set_input_files({"name":"empty.pdf","mimeType":"application/pdf","buffer":b""})
    expect(result).to_have_attribute("data-status", "size")
    pdf_input.set_input_files({"name":"markers.pdf","mimeType":"application/pdf","buffer":b"%PDF-1.7\n%%EOF\n"})
    expect(result).to_have_attribute("data-status", "candidate")
    expect(result).to_have_attribute("data-press-ready", "false")
    expect(result).to_contain_text("Neverificate")
    page.locator("#locale-en").click()
    expect(result).to_have_attribute("data-status", "candidate")
    expect(result).to_contain_text("Full prepress inspection is required")
    page.locator('[data-field="quantity"]').fill("501")
    expect(result).to_have_attribute("data-status", "stale")
    expect(pdf_input).to_have_value("")
    page.locator("#artwork-clear").click()
    expect(result).to_have_attribute("data-status", "empty")
    pdf_input.set_input_files({"name":"markers.pdf","mimeType":"application/pdf","buffer":b"%PDF-1.7\n%%EOF\n"})
    expect(result).to_have_attribute("data-status", "candidate")
    page.locator('[data-product="business-card"]').click()
    expect(result).to_have_attribute("data-status", "empty")
    expect(pdf_input).to_have_value("")
    # Verify actual browser downloads, PDF xref offsets and page geometry without a new dependency.
    import re
    def template_pdf(button, width, height, guides, folds=0):
        with page.expect_download() as downloaded:
            page.locator(button).click()
        d = downloaded.value
        assert d.suggested_filename.endswith(".pdf")
        data = Path(d.path()).read_bytes()
        assert data.startswith(b"%PDF-1.4")
        assert data.rstrip().endswith(b"%%EOF")
        start = int(re.search(rb"startxref\s+(\d+)", data).group(1))
        assert data[start:].startswith(b"xref\n")
        for i, offset in enumerate(re.findall(rb"(\d{10}) 00000 n ", data[start:]), 1):
            assert data[int(offset):].startswith(f"{i} 0 obj".encode())
        def box(key):
            return [float(x) for x in re.search(rb"/"+key+rb" \[([^\]]+)\]", data).group(1).split()]
        media, trim, bleed = box(b"MediaBox"), box(b"TrimBox"), box(b"BleedBox")
        mm = lambda p: p * 25.4 / 72
        assert abs(mm(media[2]) - width - 4) < 0.001
        assert abs(mm(media[3]) - height - 4) < 0.001
        assert abs(mm(trim[2]-trim[0])-width) < 0.001
        assert abs(mm(trim[3]-trim[1])-height) < 0.001
        assert abs(mm(trim[0])-2) < 0.001 and bleed == media
        stream = re.search(rb"stream\n(.*?)endstream", data, re.S).group(1)
        assert stream.count(b" l S") == folds
        assert (b" re S" in stream) == guides
        if guides:
            assert b"NOT FOR PRESS" in data
        else:
            assert not stream.strip()
    template_pdf("#template-download",90,50,True)
    template_pdf("#template-clean",90,50,False)
    page.locator('[data-field="widthMm"]').fill("100")
    template_pdf("#template-clean",100,50,False)
    page.locator('[data-field="widthMm"]').fill("5")
    expect(page.locator("#template-download")).to_be_disabled()
    page.locator('[data-product="leaflet"]').click()
    template_pdf("#template-download",210,297,True,1)
    page.locator('[data-field="foldType"]').select_option("Z")
    template_pdf("#template-download",210,297,True,2)
    page.locator('[data-product="brochure"]').click()
    expect(page.locator("#template-dimensions")).to_contain_text("Single-page master")
    page.locator('[data-product="folder"]').click()
    expect(page.locator("#template-download")).to_be_disabled()
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile horizontal overflow"
    assert not errors, errors
    browser.close()
    print("PRINTIDOO_PREVIEW_BROWSER=PASS")
