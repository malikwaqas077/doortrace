"""Exercise a blank project and sample through the public interface."""

from pathlib import Path
from playwright.sync_api import sync_playwright
import os

url = os.environ.get("DEMO_URL", "http://127.0.0.1:8528/doortrace/")
out = Path("/tmp/doortrace-checks")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "chrome"))
    t = b.new_page(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
    errors = []
    t.on("pageerror", lambda e: errors.append(str(e)))
    t.set_default_timeout(12000)
    t.goto(url)

    def hit(a):
        t.locator('[data-a="' + a + '"]').first.click()

    def save(n):
        t.wait_for_timeout(280)
        t.screenshot(path=str(out / (n + ".png")))

    def download(a):
        with t.expect_download() as event:
            hit(a)
        dest = out / event.value.suggested_filename
        event.value.save_as(dest)
        assert dest.stat().st_size > 50

    def submit():
        t.locator("dialog form button.primary").click()
        t.locator("dialog").wait_for(state="hidden", timeout=45000)

    def fill(name, val):
        t.locator('dialog [name="' + name + '"]').fill(val)

    def add(k, file):
        hit("add-" + k)
        t.locator("input[type=file]").set_input_files(file)
        submit()

    t.get_by_text("7 lines priced").wait_for()
    save("01-workspace")
    t.locator(".pin[data-id=D08]").click()
    assert "Meeting" in t.locator(".split").inner_text()
    t.locator(".pin[data-id=D03]").click()
    hit("tab-1")
    save("02-documents")
    hit("view-plan")
    save("03-plan")
    hit("close")
    hit("tab-2")
    save("04-comparison")
    hit("tab-4")
    assert not t.locator("[data-a=sign]").count()
    hit("next")
    hit("revision")
    t.get_by_text("Matched", exact=True).first.wait_for()
    save("05-revision")
    hit("design")
    fill("width", "980")
    t.select_option("dialog select[name=finish]", "Oak")
    fill("reason", "Example revision D confirms 980 mm and oak veneer.")
    save("06-design")
    submit()
    hit("tab-3")
    save("07-costing")
    hit("rates")
    fill("labour", "41")
    save("08-rates")
    submit()
    hit("tab-4")
    save("09-quote")
    hit("sign")
    fill("name", "Demo estimator")
    t.locator("dialog input[type=checkbox]").check()
    submit()
    save("10-sign")
    download("pdf")
    download("csv")
    download("audit")
    hit("tab-5")
    save("11-history")
    download("archive")
    download("log")
    t.reload()
    hit("tab-4")
    assert t.locator("[data-a=pdf]").count()
    hit("tab-3")
    hit("rates")
    fill("tax", "10")
    submit()
    hit("tab-4")
    assert not t.locator("[data-a=pdf]").count()
    hit("new")
    fill("name", "Westside refurbishment")
    fill("client", "Demo request")
    submit()
    add("plan", "web/Level-01.pdf")
    add("schedule", "web/Schedule.csv")
    add("spec", "web/Revision-C.txt")
    add("site", "web/Site.csv")
    hit("samplecat")
    hit("tab-0")
    t.get_by_text("8 lines priced").wait_for()
    hit("tab-1")
    add("site", "docs/schedule.png")
    hit("view-site")
    save("12-ocr")
    hit("fix-site")
    fill("tag0", "D99")
    fill("why", "Test mapping")
    submit()
    hit("tab-0")
    assert "D99" in t.locator("body").inner_text()
    t.set_viewport_size({"width": 390, "height": 844})
    save("mobile")
    assert t.evaluate("document.documentElement.scrollWidth") <= 390
    assert not errors, errors
    print(
        "PASS: six views, two projects, four input types, review reset, exports, OCR, mobile"
    )
