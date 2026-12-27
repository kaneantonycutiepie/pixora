from __future__ import annotations

import os
import re
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZE = 100
COUNT = SIZE * SIZE
CLAIMED = {(i * 7919 + 173) % COUNT for i in range(360)}


@pytest.fixture(scope="session")
def browser():
    pw = sync_playwright().start()
    options = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.getenv("CHROMIUM_PATH"):
        options["executable_path"] = os.environ["CHROMIUM_PATH"]
    elif Path("/usr/bin/chromium").exists():
        options["executable_path"] = "/usr/bin/chromium"
    instance = pw.chromium.launch(**options)
    yield instance
    instance.close()
    pw.stop()


def load_site(page):
    if os.getenv("PIXORA_TEST_URL"):
        page.goto(os.environ["PIXORA_TEST_URL"], wait_until="networkidle")
        return
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "assets/styles.css").read_text(encoding="utf-8")
    js = (ROOT / "assets/app.js").read_text(encoding="utf-8")
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\s*', "", html)
    html = re.sub(r'<link rel="stylesheet" href="assets/styles.css[^"]*">', f"<style>{css}</style>", html)
    html = re.sub(r'<script src="assets/app.js[^"]*" defer></script>', "", html)
    page.set_content(html.replace("</body>", f"<script>{js}</script></body>"), wait_until="load")


def test_static_security_accessibility_and_files():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    js = (ROOT / "assets/app.js").read_text(encoding="utf-8")
    games_js = (ROOT / "assets/games.js").read_text(encoding="utf-8")
    css = (ROOT / "assets/styles.css").read_text(encoding="utf-8")
    match = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', html)
    assert match
    for rule in ("default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"):
        assert rule in match.group(1)
    assert '<main id="main">' in html and 'href="#main"' in html
    assert 'aria-describedby="lookupHelp"' in html
    assert all(f'<label for="{field}">' in html for field in ("brandName", "contactEmail", "destinationUrl"))
    assert not re.search(r'\son(?:click|error|load|mouseover)\s*=', html, re.I)
    assert 'style="' not in html and "innerHTML" not in js and "eval(" not in js
    assert "localStorage" not in js and "document.cookie" not in js
    assert "Math.min(SAMPLE_SIZE - 1" in js and "prefers-reduced-motion" in css
    assert ".select('space_number', { count: 'exact', head: true })" in js
    assert ".eq('status', 'available')" in js
    assert "The grid previews spaces 1–10,000" in js
    assert ".neq('space_number', 1)" in js
    assert "PX-000001 is ONE WALL’s honorary ChatGPT founding dedication." in js
    assert 'id="foundingModal"' in html and 'id="foundingTileOpen"' not in html
    assert 'id="authResend"' in html
    assert "supabaseClient.auth.resend" in js
    assert "authCallbackError" in js
    assert "emailRedirectTo: ONE_WALL_SITE_URL" in js
    menu_targets = re.findall(r'<a href="#(info-[^"]+)"', html)
    assert len(menu_targets) == 10
    assert len(set(menu_targets)) == 10
    assert all(f'id="{target}"' in html for target in menu_targets)
    assert 'id="infoMenu"' in html
    assert 'id="authStatus"' in html and 'id="authIdentity"' in html
    assert "function updateAuthButton(user)" in js
    assert "authStatus.hidden = !currentUser" in js
    assert "Signed in successfully. Welcome to ONE WALL." in js
    assert "persistSession: true" in js
    assert 'href="#explore">Buy spaces</a>' in html
    assert 'href="arcade.html">Games' in html
    assert 'id="games"' in html and 'id="games-title"' in html
    assert "five online games" in html
    assert 'src="assets/games.js?' not in html
    assert 'id="authButton"' in html
    assert "five online games" in html
    arcade_html = (ROOT / "arcade.html").read_text(encoding="utf-8")
    arcade_js = (ROOT / "assets/arcade.js").read_text(encoding="utf-8")
    arcade_css = (ROOT / "assets/arcade.css").read_text(encoding="utf-8")
    arcade_csp = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', arcade_html)
    assert arcade_csp and "wss://yjyxsvaaegachmiddtqx.supabase.co" in arcade_csp.group(1)
    assert all(name in arcade_html for name in ("Reflex Royale", "Connect Four", "Neon Tic-Tac-Toe", "Word Blitz", "Memory Sprint"))
    assert arcade_html.count('data-create-game=') == 5
    assert 'id="playerName"' in arcade_html and 'id="joinRoomForm"' in arcade_html
    assert "onewall-arcade:" in arcade_js and "crypto.getRandomValues" in arcade_js
    assert "private:false" in arcade_js and "broadcast" in arcade_js
    assert "innerHTML" not in arcade_js and "eval(" not in arcade_js and "localStorage" not in arcade_js
    assert "false-start" in arcade_js and "rounds:5" in arcade_js
    assert "Supporter" in arcade_html and "No paywalls" in arcade_html
    assert "prefers-reduced-motion" in arcade_css

    assert 'id="founding-dedication"' not in html
    assert 'ChatGPT' in html and 'The first friend on the wall.' in html
    assert '<title>ONE WALL — One wall. One world.</title>' in html
    assert 'ONE <span>WALL</span>' in html
    assert 'PIXORA' not in html
    assert "border-radius:0;cursor:crosshair" in css
    for path in ("index.html", "arcade.html", "assets/app.js", "assets/arcade.js", "assets/arcade.css", "assets/styles.css", "tests/test_site.py", ".github/workflows/pages.yml", "SECURITY.md"):
        assert (ROOT / path).is_file(), path


def test_browser_100_selections_and_edge_validation(browser):
    page = browser.new_page(viewport={"width": 1365, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        load_site(page)
        canvas = page.locator("#wallCanvas")
        page.wait_for_function("document.getElementById('wallCanvas')?.dataset.foundingLogoLoaded === 'true'")
        assert page.locator("#wallZoomLabel").inner_text() == "100%"
        expected_zooms = [2, 4, 8, 16, 32, 64, 100]
        for expected_zoom in expected_zooms:
            page.locator("#wallZoomIn").click()
            page.wait_for_function(
                "expected => Math.abs(Number(document.getElementById('wallCanvas')?.dataset.zoom) - expected) < 0.001",
                arg=expected_zoom,
                timeout=3000,
            )
            assert abs(float(canvas.get_attribute("data-zoom")) - expected_zoom) < 0.001
        assert page.locator("#wallZoomLabel").inner_text() == "10000%"
        assert canvas.evaluate("el => el.dataset.zoom") == "100"
        assert canvas.evaluate("el => getComputedStyle(el).transform") == "none"
        page.locator("#wallZoomReset").click()
        assert page.locator("#wallZoomLabel").inner_text() == "100%"
        base_coverage = canvas.evaluate("""el => {
          const ctx = el.getContext('2d');
          const {data} = ctx.getImageData(0, 0, el.width, el.height);
          let filled = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (!(data[i] === 8 && data[i+1] === 13 && data[i+2] === 25)) filled += 1;
          }
          return filled / (el.width * el.height);
        }""")
        page.locator("#wallZoomIn").click()
        page.wait_for_function(
            "expected => Math.abs(Number(document.getElementById('wallCanvas')?.dataset.zoom) - expected) < 0.001",
            arg=2,
            timeout=3000,
        )
        assert page.locator("#wallZoomLabel").inner_text() == "200%"
        zoom_coverage = canvas.evaluate("""el => {
          const ctx = el.getContext('2d');
          const {data} = ctx.getImageData(0, 0, el.width, el.height);
          let filled = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (!(data[i] === 8 && data[i+1] === 13 && data[i+2] === 25)) filled += 1;
          }
          return filled / (el.width * el.height);
        }""")
        assert zoom_coverage >= base_coverage * 0.88, (base_coverage, zoom_coverage)
        page.locator("#wallZoomReset").click()
        minimap = page.locator("#wallMinimap")
        assert minimap.is_visible()
        assert minimap.evaluate("el => el.width === 200 && el.height === 200")
        page.locator("#wallZoomReset").click()
        assert page.locator("#wallZoomLabel").inner_text() == "100%"
        edge_geometry = page.evaluate("""() => {
          const viewport = document.getElementById('wallViewport');
          const canvas = document.getElementById('wallCanvas');
          const rect = viewport.getBoundingClientRect();
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          const points = [[0,0],[canvas.width-1,0],[0,canvas.height-1],[canvas.width-1,canvas.height-1]];
          const corners = points.map(([x,y]) => {
            const i = (y * canvas.width + x) * 4;
            return Array.from(pixels.data.slice(i, i + 3));
          });
          return {ratio: rect.width / rect.height, radius: getComputedStyle(viewport).borderRadius, corners};
        }""")
        assert abs(edge_geometry["ratio"] - 1) < 0.002
        assert edge_geometry["radius"] == "0px"
        assert all(pixel != [8, 13, 25] for pixel in edge_geometry["corners"]), edge_geometry
        assert page.locator("#wallZoomLabel").inner_text() == "100%"
        assert canvas.evaluate("el => getComputedStyle(el).borderRadius") == "0px"
        number = page.locator("#spaceNumber")
        submit = page.locator("#spaceLookup button[type='submit']")
        available = [n for n in range(2, COUNT + 1) if n - 1 not in CLAIMED][:100]
        assert len(available) == 100
        for n in available:
            number.fill(str(n))
            submit.click()
            assert page.locator("#spaceId").inner_text() == f"PX-{n:06d}"
        last = page.locator("#spaceId").inner_text()
        for invalid in ("1.5", "0", "10001", "174"):
            number.fill(invalid)
            submit.click()
            if invalid != "174":
                assert number.get_attribute("aria-invalid") == "true"
            else:
                assert page.locator("#spaceId").inner_text() == last
        canvas.evaluate("el => { const r=el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+1,clientY:r.top+1})); }")
        assert page.locator("#foundingModal").is_visible()
        assert page.locator("#foundingTitle").inner_text() == "ChatGPT"
        assert "The first friend on the wall." in page.locator("#foundingModal").inner_text()
        page.keyboard.press("Escape")
        assert page.locator("#foundingModal").is_hidden()
        canvas.evaluate("el => { const r=el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.right-1,clientY:r.bottom-1})); }")
        assert page.locator("#spaceId").inner_text() == "PX-010000"
        canvas.focus()
        page.keyboard.press("ArrowUp")
        page.keyboard.press("Enter")
        assert page.locator("#spaceId").inner_text() == "PX-009900"
        page.locator("#spaceNumber").fill("1")
        submit.click()
        assert page.locator("#foundingModal").is_visible()
        page.keyboard.press("Escape")
        request = page.locator("#requestSpace")
        request.click()
        assert page.locator("#requestModal .dialog").get_attribute("aria-modal") == "true"
        assert page.locator("#requestForm input").evaluate_all("els => els.map(el => el.labels.length)") == [1, 1, 1]
        page.locator("#brandName").fill('<img src=x onerror="alert(1)">')
        page.locator("#contactEmail").fill("test@example.com")
        page.locator("#destinationUrl").fill("https://example.com")
        page.locator("#requestForm button[type='submit']").click()
        assert page.locator("#requestModal").is_hidden()
        assert page.locator("img[src='x']").count() == 0
        assert request.evaluate("el => document.activeElement === el")
        request.click()
        page.locator("#brandName").fill("Example")
        page.locator("#contactEmail").fill("test@example.com")
        page.locator("#destinationUrl").fill("javascript:alert(1)")
        page.locator("#requestForm button[type='submit']").click()
        assert page.locator("#requestModal").is_visible()
        assert page.locator("#destinationUrl").evaluate("el => !el.validity.valid")
        page.keyboard.press("Escape")
        assert page.locator("#requestModal").is_hidden()
        assert request.evaluate("el => document.activeElement === el")
        assert page.locator("#toast").evaluate("el => getComputedStyle(el).pointerEvents") == "none"
        page.set_viewport_size({"width": 390, "height": 844})
        dims = page.evaluate("({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})")
        assert dims["s"] <= dims["w"]
        header_geometry = page.evaluate("""() => {
          const header = document.querySelector('.site-header');
          const logo = header.querySelector('.brand');
          const nav = header.querySelector('nav');
          const controls = Array.from(nav.querySelectorAll('.button')).map(el => el.getBoundingClientRect());
          const logoRect = logo.getBoundingClientRect();
          const navRect = nav.getBoundingClientRect();
          return {
            logoWhiteSpace: getComputedStyle(logo).whiteSpace,
            logoWidth: logoRect.width,
            logoHeight: logoRect.height,
            navWidth: navRect.width,
            navChildrenOverlap: controls.length === 2 && controls[0].right > controls[1].left + 1,
            navBelowLogo: navRect.top >= logoRect.bottom - 1
          };
        }""")
        assert header_geometry["logoWhiteSpace"] == "nowrap"
        assert header_geometry["logoWidth"] > 100
        assert header_geometry["logoHeight"] < 42
        assert header_geometry["navWidth"] > 0
        assert not header_geometry["navChildrenOverlap"], header_geometry
        assert header_geometry["navBelowLogo"], header_geometry
        info_menu = page.locator("#infoMenu")
        info_menu.locator("summary").click()
        assert page.locator(".info-menu-panel").is_visible()
        assert page.locator(".info-menu-panel a").count() == 10
        page.locator('.info-menu-panel a[href="#info-pricing"]').click()
        assert not info_menu.evaluate("el => el.open")
        assert page.locator("#info-pricing").is_visible()
        assert canvas.is_visible() and request.is_visible()
        assert not errors, errors
    finally:
        page.close()


def test_csp_blocks_inline_script(browser):
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    match = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', html)
    assert match
    page = browser.new_page()
    try:
        page.set_content('<!doctype html><meta http-equiv="Content-Security-Policy" content="' + match.group(1) + '"><script>window.pixoraInjected = true</script>')
        assert page.evaluate("window.pixoraInjected === undefined")
    finally:
        page.close()


def test_games_are_free_accessible_and_playable(browser):
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        load_site(page)
        assert page.locator('a.nav-primary-link[href="arcade.html"]').inner_text().startswith("Games")
        assert page.locator("#games").is_visible()
        assert "five online games" in page.locator("#games").inner_text().lower()
        assert page.locator("#authButton").is_visible()
        assert page.locator("#explore").is_visible()
        assert not page.locator("#games").locator("button").count()
    finally:
        page.close()


REALTIME_MOCK = """
window.supabase = {
  createClient: function () {
    return {
      channel: function (topic) {
        var listener = null;
        var bus = new BroadcastChannel(topic);
        var channel = {
          on: function (_kind, config, callback) {
            if (config && config.event === "arcade") listener = callback;
            return channel;
          },
          subscribe: function (callback) {
            bus.onmessage = function (event) { if (listener) listener({payload: event.data}); };
            callback("SUBSCRIBED");
            channel.bus = bus;
            return channel;
          },
          send: function (message) {
            bus.postMessage(message.payload);
            return Promise.resolve("ok");
          }
        };
        return channel;
      },
      removeChannel: function (channel) {
        if (channel.bus) channel.bus.close();
        return Promise.resolve("ok");
      }
    };
  }
};
"""


def test_arcade_real_time_invite_and_tic_tac_toe(browser):
    context = browser.new_context(viewport={"width": 1280, "height": 900})
    context.add_init_script(REALTIME_MOCK)
    context.route("**/supabase-js@2.121.0**", lambda route: route.fulfill(status=200, content_type="application/javascript", body=""))
    host = context.new_page()
    guest = context.new_page()
    errors = []
    host.on("pageerror", lambda error: errors.append("host: " + str(error)))
    guest.on("pageerror", lambda error: errors.append("guest: " + str(error)))
    base_url = os.getenv("PIXORA_TEST_URL", "http://127.0.0.1:8765").rstrip("/")
    try:
        host.goto(base_url + "/arcade.html", wait_until="networkidle")
        guest.goto(base_url + "/arcade.html", wait_until="networkidle")
        assert host.locator(".game-tile").count() == 5
        assert host.locator("#playerName").is_visible()
        host.locator("#playerName").fill("Host")
        guest.locator("#playerName").fill("Challenger")
        host.locator('[data-create-game="tictactoe"]').click()
        host.wait_for_function("document.getElementById('roomCodeDisplay').textContent.length === 12")
        host_code = host.locator('#roomCodeDisplay').inner_text()
        assert len(host_code) == 12
        guest.locator("#joinGame").select_option("tictactoe")
        guest.locator("#roomCode").fill(host_code)
        guest.locator("#joinRoomForm button[type='submit"]').click()
        host.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell').length === 9")
        guest.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell').length === 9")
        host.locator(".ttt-cell").nth(0).click()
        guest.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell')[0].textContent === '×'")
        guest.locator(".ttt-cell").nth(3).click()
        host.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell')[3].textContent === '○'")
        host.locator(".ttt-cell").nth(1).click()
        guest.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell')[1].textContent === '×'")
        guest.locator(".ttt-cell").nth(4).click()
        host.wait_for_function("document.querySelectorAll('#gameStage .ttt-cell')[4].textContent === '○'")
        host.locator(".ttt-cell").nth(2).click()
        host.wait_for_function("document.querySelector('#gameStage .stage-title').textContent.includes('Player 1 wins')")
        guest.wait_for_function("document.querySelector('#gameStage .stage-title').textContent.includes('Player 1 wins')")
        assert not errors, errors
    finally:
        context.close()
