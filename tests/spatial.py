"""Run against a local static server. See README for setup and test selection."""

import os, sys, traceback, tempfile, shutil
from playwright.sync_api import sync_playwright

out = os.environ.get("SHOTS") or tempfile.mkdtemp(prefix="siddos-")
os.makedirs(out, exist_ok=True)
print("Screenshots", out)
base = "http://localhost:3000/"
errors = []
failures = []


def check(name, fn):
    try:
        fn()
        print("PASS", name, flush=True)
    except Exception:
        failures.append(name)
        print("FAIL", name, p.url, flush=True)
        traceback.print_exc()
        p.screenshot(path=os.path.join(out, "failure-" + name + ".png"))


def shot(name):
    p.wait_for_timeout(450)
    p.screenshot(path=os.path.join(out, name + ".png"))


def key(k):
    p.keyboard.press(k)


def click(s):
    p.locator(s).first.click()


def active(id):
    p.wait_for_function('id=>document.querySelector(".active")?.id===id', arg=id)


def load(id):
    p.goto(base + "?test=" + id + "#" + id)
    p.wait_for_selector("body.ready")


def command(s):
    p.fill("#cmd", s)
    key("Enter")


def intro():
    p.goto(base)
    p.wait_for_selector(".assembling")
    shot("01-boot")
    p.wait_for_timeout(1240)
    shot("02-construction")
    p.wait_for_selector("body:not(.assembling)", timeout=7000)
    active("home")
    shot("03-home")
    assert p.evaluate("localStorage.getItem('siddos-boot')") == "done"
    p.reload()
    p.wait_for_selector(".assembling")
    p.wait_for_selector("body:not(.assembling)", timeout=1100)
    click('[data-tool="system"]')
    click('[data-tool="reboot"]')
    p.wait_for_selector(".assembling")
    click("#skip-build")
    active("home")
    p.evaluate("localStorage.clear()")
    p.goto(base + "?first")
    p.wait_for_selector(".assembling")
    key("Escape")
    assert not p.locator(".assembling").count()
    p.evaluate("localStorage.clear()")
    p.goto(base + "?first")
    p.wait_for_selector(".assembling")
    p.evaluate("location.hash='chip8'")
    active("chip-8")
    assert not p.locator(".assembling").count()


def navigation():
    load("home")
    key("ArrowDown")
    active("unveil")
    key("End")
    active("contact")
    key("Home")
    active("home")
    click('.hud a[href="#contact"]')
    click('.hud a[href="#about"]')
    active("about")
    p.go_back()
    active("contact")
    p.go_forward()
    active("about")
    load("home")
    p.wait_for_timeout(350)
    active("home")
    for name in ids[1:]:
        p.mouse.wheel(0, 880)
        active(name)
        p.wait_for_timeout(175)
    print("wheel", p.url)


def rail():
    load("home")
    for i, id in enumerate(ids):
        p.locator("#steps button").nth(i).click()
        active(id)


def projects():
    load("home")
    click('a[href="#projects"]')
    for id in ids[1:8]:
        click('.grid [data-go="' + id + '"]')
        active(id)
        click(".active [data-read]")
        p.wait_for_selector("dialog.reader")
        key("Escape")
        key("Escape")
        p.wait_for_selector(".grid")
    key("Escape")


def links():
    for id in ids + ["projects", "work", "chip8", "skills", "terminal"]:
        load(id)
        p.reload()
        p.wait_for_timeout(330)
        if id in ["terminal", "projects"]:
            assert p.locator("dialog[open]").count(), id
        else:
            current = p.locator(".active").get_attribute("id")
            assert current == {
                "chip8": "chip-8",
                "work": "unveil",
                "skills": "about",
            }.get(id, id), (id, current)


def tools():
    load("home")
    click(".tools [data-tool=find]")
    p.fill(".find input", "zzzzzxy")
    assert p.locator("#results").inner_text() == ""
    key("Escape")
    assert p.evaluate("document.activeElement.dataset.tool") == "find"
    for shortcut in ["Meta+k", "Control+k"]:
        key(shortcut)
        p.fill(".find input", "chip")
        key("ArrowDown")
        key("ArrowUp")
        key("Enter")
        active("chip-8")
    click("[data-tool=files]")
    p.get_by_role("button", name="[+] PROJECTS/").click()
    p.get_by_role("button", name="[+] GRID-X/").click()
    key("ArrowDown")
    key("Enter")
    active("grid-x")
    click("[data-tool=files]")
    p.get_by_role("button", name="EXPERIENCE.LOG").click()
    active("experience")
    click(".active summary")
    assert p.locator(".active details[open]").count()
    load("contact")
    click("#copy")
    p.wait_for_function('()=>document.querySelector("#copied").textContent==="Copied"')
    assert p.evaluate("navigator.clipboard.readText()") == p.inner_text("#email")


def terminal():
    load("home")
    key("Backquote")
    p.wait_for_selector("#cmd")
    assert p.evaluate(
        """async()=>{const {vigenere}=await import('/js/terminal.js'),{cipher}=await import('/js/filesystem.js');return vigenere('THE VOID SEES YOU')===cipher&&vigenere(cipher,-1)==='THE VOID SEES YOU'}"""
    )
    for line in [
        "help",
        "pwd",
        "whoami",
        "ls",
        "ls -la",
        "cat .signal",
        "hint",
        "solve the void sees you",
        "cd projects",
        "cd chip-8",
        "cat README.txt",
        "cd ..",
        "cd ~",
        "tree",
        "projects",
        "experience",
        "achievements",
        "education",
        "skills",
        "contact",
        "now",
        "neofetch",
        "date",
        "time",
        "history",
        "coffee",
        "42",
        "sudo",
        "fortune",
        "credits",
        "hep",
        "cd fake",
        "cat unknown",
        "<img src=x onerror=alert(1)>",
    ]:
        command(line)
    text = p.locator(".output").inner_text()
    for check in [
        "second sky",
        "SDL2",
        "Unknown directory",
        "File not found",
        "Did you mean help",
        "IST",
        "Kozhikode",
        "<img",
    ]:
        assert check in text, check
    assert not p.locator(".output img").count()
    key("ArrowUp")
    assert p.input_value("#cmd").startswith("<img")
    key("ArrowDown")
    for a, bv in [
        ("hel", "help "),
        ("cd pro", "cd PROJECTS/"),
        ("cat ab", "cat ABOUT.TXT"),
    ]:
        p.fill("#cmd", a)
        key("Tab")
        assert p.input_value("#cmd") == bv, p.input_value("#cmd")
    key("Control+l")
    assert p.locator(".output").inner_text() == ""
    command("pwd")
    command("clear")
    assert p.locator(".output").inner_text() == ""
    p.evaluate("window.open=(url)=>window.opened=url")
    for name in ["github", "linkedin"]:
        command(name)
        assert name in p.evaluate("window.opened")
    command("email")
    assert p.evaluate("window.opened").startswith("mailto:")
    command("exit")
    assert not p.locator("dialog[open]").count()
    for cmd, id in [
        ("open cHiP8", "chip-8"),
        ("about", "about"),
        ("resume", "resume"),
        ("lab", "lab"),
        ("writing", "writings"),
    ]:
        key("Backquote")
        command(cmd)
        active(id)
    key("Backquote")
    command("classic")
    p.wait_for_selector("#classic-view")
    key("Backquote")
    command("spatial")
    p.wait_for_selector("#classic-view", state="hidden")
    key("Backquote")
    command("reboot")
    p.wait_for_selector(".assembling")
    key("Escape")


def shots():
    load("unveil")
    shot("04-project")
    click(".active [data-read]")
    shot("05-readme")
    key("Escape")
    click('.active a[href="#projects"]')
    shot("06-overview")
    key("Escape")
    key("Backquote")
    command("ls")
    command("neofetch")
    shot("07-terminal")
    key("Escape")
    click("[data-tool=files]")
    shot("08-files")
    key("Escape")
    key("Control+k")
    p.fill(".find input", "chip")
    shot("09-find")
    key("Escape")
    for i, n in enumerate(
        ["experience", "achievements", "contact", "lab", "about", "now", "classic"]
    ):
        load(n)
        if n == "experience":
            click("#experience details:nth-of-type(2) summary")
        if n == "classic":
            p.wait_for_timeout(1000)
        shot(str(10 + i) + "-" + n)


def mobile():
    p.set_viewport_size(dict(width=390, height=844))
    load("home")
    shot("17-mobile-home")
    click("[data-tool=files]")
    p.get_by_role("button", name="[+] PROJECTS/").click()
    p.get_by_role("button", name="[+] CHIP-8/").click()
    p.get_by_role("button", name="Open CHIP-8").click()
    active("chip-8")
    p.wait_for_timeout(500)
    shot("18-mobile-project")
    click("footer [data-tool=terminal]")
    command("neofetch")
    shot("19-mobile-terminal")
    p.set_viewport_size(dict(width=390, height=420))
    command("ls")
    assert p.locator("#cmd").bounding_box()["y"] < 380


def fallback():
    page = b.new_page(java_script_enabled=False, viewport=dict(width=320, height=568))
    page.goto(base)
    assert page.locator(".scene:visible").count() == len(ids)
    assert page.locator('a[href="classic.html"]').count()
    assert page.evaluate("document.documentElement.scrollWidth") == 320
    page.close()


def sizes():
    p.emulate_media(reduced_motion="reduce")
    p.goto(base)
    assert not p.locator(".assembling").count()
    for w, h in [
        (320, 568),
        (360, 640),
        (375, 812),
        (390, 844),
        (412, 915),
        (768, 1024),
        (1024, 768),
        (1366, 768),
        (1440, 900),
        (1920, 1080),
        (844, 390),
        (568, 320),
    ]:
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_timeout(90)
        issues = p.evaluate(
            """async()=>{const issues=[];for(const button of document.querySelectorAll('#steps button')){button.click();await new Promise(requestAnimationFrame);const el=document.querySelector('.active'),p=el.querySelector('.panel'),b=el.getBoundingClientRect();if(p.scrollWidth>p.clientWidth+1||document.documentElement.scrollWidth>innerWidth||b.top<document.querySelector('.hud').offsetHeight-1||b.bottom>innerHeight-document.querySelector('footer').offsetHeight+1||el.id==='home'&&p.scrollHeight>p.clientHeight+2)issues.push([el.id,p.clientWidth,p.scrollWidth,p.clientHeight,p.scrollHeight,b.top,b.bottom])} return issues}"""
        )
        print(w, h, issues)
        assert not issues, (w, h, issues)


def perf():
    p.emulate_media(reduced_motion="no-preference")
    for w, h in [(1440, 900), (390, 844)]:
        p.set_viewport_size(dict(width=w, height=h))
        load("home")
        p.wait_for_timeout(900)
        print(
            w,
            p.evaluate(
                """async()=>{let t=performance.now(),frames=0,draws=0,eye=0;let proto=CanvasRenderingContext2D.prototype, orig=proto.fillRect, clear=proto.clearRect;proto.fillRect=function(...a){if(a[0]==0&&a[1]==0&&this.canvas.id==='world')draws++;return orig.apply(this,a)};proto.clearRect=function(...a){if(this.canvas.id==='eye')eye++;return clear.apply(this,a)};while(performance.now()-t<3000){await new Promise(requestAnimationFrame);frames++}return {frames,draws,eye}}"""
            ),
        )


with sync_playwright() as pl:
    b = pl.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page(
        viewport=dict(width=1440, height=900),
        permissions=["clipboard-read", "clipboard-write"],
    )
    p.set_default_timeout(6000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
    p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    load("home")
    ids = p.locator(".scene").evaluate_all("els=>els.map(el=>el.id)")
    for fn in [
        intro,
        navigation,
        rail,
        projects,
        links,
        tools,
        terminal,
        shots,
        mobile,
        fallback,
        sizes,
        perf,
    ]:
        if len(sys.argv) == 1 or fn.__name__ in sys.argv:
            check(fn.__name__, fn)
    print("ERRORS", errors)
    assert not failures and not errors, (failures, errors)
