#!/usr/bin/env python3
"""Black-box AFNOVA demo checks; no production-source inspection.

Run a static server for prototype/ separately, then:
    python3 tests/test_prototype.py --url http://127.0.0.1:3000

Requires Python Playwright and Chromium (default: /usr/bin/chromium).
Override the browser with --chromium /path/to/chromium. The suite launches
its own headless browser, opens a fresh page for each test, and never uploads
selected file contents to an external service. No workflow is modified.
"""

import argparse
import os
import unittest

from playwright.sync_api import sync_playwright


BASE_URL = "http://127.0.0.1:3000"
CHROMIUM = "/usr/bin/chromium"
API_METHODS = [
    "getState", "start", "pause", "resume", "cancel", "reset",
    "selectFile", "selectRecipient", "accept", "reject",
]
BUSY_STATES = ("connecting", "waiting", "transferring", "paused")


class PrototypeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 1440, "height": 1100})
        self.addCleanup(self.context.close)
        self.page = self.context.new_page()
        self.console_errors = []
        self.page.on("pageerror", lambda error: self.console_errors.append(str(error)))
        self.page.goto(BASE_URL, wait_until="domcontentloaded")
        self.page.wait_for_function("() => !!window.AFNOVA", timeout=5000)
        self.assertEqual(self.state()["status"], "ready")

    def tearDown(self):
        self.assertEqual(self.console_errors, [], "Unexpected JavaScript exception")

    def state(self):
        return self.page.evaluate("() => window.AFNOVA.getState()")

    def action(self, name, argument=None):
        self.assertIn(name, API_METHODS)
        return self.page.evaluate(
            "([name, arg]) => arg === null ? window.AFNOVA[name]() : window.AFNOVA[name](arg)",
            [name, argument],
        )

    def wait_state(self, status, timeout=4000):
        self.page.wait_for_function(
            "status => window.AFNOVA.getState().status === status", arg=status, timeout=timeout
        )
        return self.state()

    def wait_progress(self, minimum=0, timeout=4000):
        self.page.wait_for_function(
            "minimum => window.AFNOVA.getState().progress > minimum",
            arg=minimum, timeout=timeout,
        )
        return self.state()

    def enter_phase(self, phase):
        self.action("reset")
        self.action("start")
        if phase == "connecting":
            self.assertEqual(self.state()["status"], "connecting")
            return
        self.wait_state("waiting")
        if phase in ("transferring", "paused"):
            self.action("accept")
            self.wait_progress()
        if phase == "paused":
            self.action("pause")
        self.assertEqual(self.state()["status"], phase)

    def alternate_recipient(self):
        ids = self.page.locator("[data-recipient]").evaluate_all(
            "nodes => nodes.map(node => node.dataset.recipient)"
        )
        choices = [value for value in ids if value and value != self.state()["recipientId"]]
        self.assertTrue(choices, "Recipient dialog must expose an alternative data-recipient ID")
        return choices[0]

    def assert_no_mutation(self, js, argument=None):
        result = self.page.evaluate(
            """([script, arg]) => {
                const before = window.AFNOVA.getState();
                new Function('arg', script)(arg);
                return {before, after: window.AFNOVA.getState()};
            }""",
            [js, argument],
        )
        for key in ("status", "progress", "file", "recipientId", "elapsed"):
            self.assertEqual(result["after"][key], result["before"][key], key)

    def assert_no_horizontal_overflow(self):
        dimensions = self.page.evaluate(
            """() => ({
                viewport: innerWidth,
                document: document.documentElement.scrollWidth,
                body: document.body.scrollWidth
            })"""
        )
        self.assertLessEqual(dimensions["document"], dimensions["viewport"] + 1, dimensions)
        self.assertLessEqual(dimensions["body"], dimensions["viewport"] + 1, dimensions)
        # overflow-x:hidden can conceal broken controls, so inspect their boxes too.
        offscreen = self.page.locator("button").evaluate_all(
            """nodes => nodes.filter(node => {
                const box = node.getBoundingClientRect();
                const style = getComputedStyle(node);
                return box.width && box.height && style.visibility !== 'hidden' &&
                    (box.left < -1 || box.right > innerWidth + 1);
            }).map(node => node.id || node.textContent.trim())"""
        )
        self.assertEqual(offscreen, [], "Controls extend beyond the viewport")

    def test_01_api_initial_state_and_detached_snapshot(self):
        methods = self.page.evaluate(
            "names => names.filter(name => typeof window.AFNOVA[name] !== 'function')",
            API_METHODS,
        )
        self.assertEqual(methods, [])
        initial = self.state()
        for key in ("status", "progress", "file", "recipientId", "elapsed"):
            self.assertIn(key, initial)
        self.assertEqual(initial["progress"], 0)
        self.assertEqual(initial["elapsed"], 0)
        self.assertEqual(initial["recipientId"], "nova-phone")
        self.assertEqual(initial["file"]["size"], 248 * 1048576)
        self.page.evaluate("""() => {
            const snapshot = window.AFNOVA.getState();
            snapshot.status = 'completed';
            snapshot.progress = 100;
            snapshot.file.name = 'changed outside the application';
            snapshot.file.size = 1;
        }""")
        self.assertEqual(self.state(), initial)

    def test_02_waiting_requires_explicit_simulated_acceptance(self):
        self.page.locator("#startTransfer").click()
        self.wait_state("waiting")
        self.page.wait_for_timeout(1300)
        self.assertEqual(self.state()["progress"], 0)
        self.assertEqual(self.state()["elapsed"], 0)
        self.action("start")
        self.action("resume")
        self.action("pause")
        self.page.wait_for_timeout(350)
        self.assertEqual(self.state()["status"], "waiting")
        self.assertEqual(self.state()["progress"], 0)
        self.assertTrue(self.page.locator("#acceptTransfer").is_visible())
        self.page.locator("#acceptTransfer").click()
        self.wait_state("transferring")
        self.wait_progress()
        self.assertRegex(self.page.locator("body").inner_text(), r"محاكاة|تجريبي|نموذج")

    def test_03_busy_api_rejects_file_and_recipient_mutation(self):
        other = self.alternate_recipient()
        for phase in BUSY_STATES:
            with self.subTest(phase=phase):
                self.enter_phase(phase)
                self.assert_no_mutation(
                    "window.AFNOVA.selectFile(new File(['replacement'], 'replacement.txt'));"
                    "window.AFNOVA.selectRecipient(arg);", other,
                )

    def test_04_busy_drop_and_input_change_reject_file_mutation(self):
        for phase in BUSY_STATES:
            with self.subTest(phase=phase):
                self.enter_phase(phase)
                self.assert_no_mutation("""
                    const transfer = new DataTransfer();
                    transfer.items.add(new File(['replacement'], 'busy-drop.txt'));
                    document.getElementById('dropzone').dispatchEvent(new DragEvent('drop', {
                        bubbles: true, cancelable: true, dataTransfer: transfer
                    }));
                    const input = document.getElementById('fileInput');
                    input.files = transfer.files;
                    input.dispatchEvent(new Event('change', {bubbles: true}));
                """)

    def test_05_pause_is_distinct_and_resume_preserves_progress(self):
        self.enter_phase("transferring")
        self.action("pause")
        paused = self.state()
        self.assertEqual(paused["status"], "paused")
        self.assertGreater(paused["progress"], 0)
        self.page.wait_for_timeout(800)
        self.assertEqual(self.state(), paused)
        self.assertRegex(self.page.locator("#transferState").inner_text(), r"مؤقت|متوقف|متوقّف")
        self.action("resume")
        self.wait_state("transferring")
        self.wait_progress(paused["progress"])

    def test_06_cancel_clears_callbacks_in_every_busy_phase(self):
        for phase in BUSY_STATES:
            with self.subTest(phase=phase):
                self.enter_phase(phase)
                self.action("cancel")
                cancelled = self.state()
                self.assertEqual(cancelled["status"], "cancelled")
                self.page.wait_for_timeout(1200)
                self.assertEqual(self.state(), cancelled)
                self.action("accept")
                self.action("resume")
                self.assertEqual(self.state(), cancelled)

    def test_07_reset_clears_callbacks_in_every_busy_phase(self):
        for phase in BUSY_STATES:
            with self.subTest(phase=phase):
                self.enter_phase(phase)
                self.action("reset")
                reset = self.state()
                self.assertEqual(reset["status"], "ready")
                self.assertEqual(reset["progress"], 0)
                self.assertEqual(reset["elapsed"], 0)
                self.page.wait_for_timeout(1200)
                self.assertEqual(self.state(), reset)

    def test_08_old_connection_callback_cannot_advance_new_session(self):
        self.action("start")
        self.page.wait_for_timeout(450)
        self.action("reset")
        self.action("start")
        self.page.wait_for_timeout(550)
        # Earlier session would have connected by now; this session should not.
        self.assertEqual(self.state()["status"], "connecting")
        self.wait_state("waiting")
        self.assertEqual(self.state()["progress"], 0)

    def test_09_reject_ends_waiting_without_transfer(self):
        self.enter_phase("waiting")
        self.page.locator("#rejectTransfer").click()
        rejected = self.state()
        self.assertIn(rejected["status"], ("cancelled", "ready"))
        self.assertEqual(rejected["progress"], 0)
        self.page.wait_for_timeout(1200)
        self.assertEqual(self.state(), rejected)
        self.action("accept")
        self.assertEqual(self.state(), rejected)

    def test_10_completion_and_automatic_restart(self):
        self.enter_phase("transferring")
        completed = self.wait_state("completed", timeout=25000)
        self.assertEqual(completed["progress"], 100)
        self.assertIn("100", self.page.locator("#progressValue").inner_text())
        self.page.wait_for_timeout(700)
        self.assertEqual(self.state(), completed)
        self.action("start")
        self.assertEqual(self.state()["status"], "connecting")
        self.assertEqual(self.state()["progress"], 0)
        self.assertEqual(self.state()["elapsed"], 0)
        self.wait_state("waiting")
        self.assertEqual(self.state()["progress"], 0)

    def test_11_file_picker_and_ready_recipient_selection(self):
        self.page.locator("#fileInput").set_input_files({
            "name": "مستند جديد.txt", "mimeType": "text/plain", "buffer": b"12345678"
        })
        self.assertEqual(self.state()["file"]["name"], "مستند جديد.txt")
        self.assertEqual(self.state()["file"]["size"], 8)
        self.assertEqual(self.state()["status"], "ready")
        other = self.alternate_recipient()
        self.action("selectRecipient", other)
        self.assertEqual(self.state()["recipientId"], other)
        self.action("start")
        self.wait_state("waiting")
        self.assertEqual(self.state()["recipientId"], other)

    def test_12_dropzone_keyboard_and_drag_payload(self):
        dropzone = self.page.locator("#dropzone")
        # A native button already supplies the button role and keyboard focus.
        self.assertTrue(dropzone.evaluate("node => node.tagName === 'BUTTON' || node.getAttribute('role') === 'button'"))
        self.assertGreaterEqual(dropzone.evaluate("node => node.tabIndex"), 0)
        choosers = []
        self.page.on("filechooser", lambda chooser: choosers.append(chooser))
        for key in ("Enter", "Space"):
            with self.subTest(key=key):
                dropzone.focus()
                before_scroll = self.page.evaluate("scrollY")
                count = len(choosers)
                with self.page.expect_file_chooser(timeout=2000):
                    dropzone.press(key)
                self.page.wait_for_timeout(150)
                self.assertEqual(len(choosers), count + 1)
                self.assertEqual(self.page.evaluate("scrollY"), before_scroll)
        nested = dropzone.locator("button")
        if nested.count():
            count = len(choosers)
            nested.first.focus()
            with self.page.expect_file_chooser(timeout=2000):
                nested.first.press("Enter")
            self.page.wait_for_timeout(150)
            self.assertEqual(len(choosers), count + 1, "Nested chooser opens the picker twice")
        before_empty = self.state()
        dropzone.evaluate("node => node.dispatchEvent(new DragEvent('drop', {"
                          "bubbles: true, cancelable: true, dataTransfer: new DataTransfer()}))")
        self.assertEqual(self.state(), before_empty)
        dropzone.evaluate("""node => {
            const transfer = new DataTransfer();
            transfer.items.add(new File(['ABC'], 'dropped.txt'));
            node.dispatchEvent(new DragEvent('dragover', {
                bubbles: true, cancelable: true, dataTransfer: transfer
            }));
            node.dispatchEvent(new DragEvent('drop', {
                bubbles: true, cancelable: true, dataTransfer: transfer
            }));
        }""")
        self.assertEqual(self.state()["file"]["name"], "dropped.txt")
        self.assertEqual(self.state()["file"]["size"], 3)
        self.assertFalse(dropzone.evaluate("node => node.classList.contains('over')"))

    def test_13_filename_is_text_and_safe_on_mobile(self):
        self.page.set_viewport_size({"width": 320, "height": 900})
        name = '<img data-afnova-xss="yes" src=x onerror="window.__afnovaXss=1">' + "ع" * 250 + '.zip'
        self.page.evaluate("name => window.AFNOVA.selectFile(new File(['x'], name))", name)
        self.assertEqual(self.state()["file"]["name"], name)
        self.assertTrue(self.page.get_by_text(name, exact=True).first.is_visible())
        self.assertEqual(self.page.locator("[data-afnova-xss]").count(), 0)
        self.assertFalse(self.page.evaluate("() => !!window.__afnovaXss"))
        self.assert_no_horizontal_overflow()

    def test_14_rtl_and_mobile_viewports(self):
        self.assertEqual(self.page.locator("html").get_attribute("lang"), "ar")
        self.assertEqual(self.page.locator("html").get_attribute("dir"), "rtl")
        for width in (320, 360, 390, 768, 1440):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": 900})
                self.assert_no_horizontal_overflow()
                self.assertTrue(self.page.locator("#startTransfer").is_visible())
                self.assertTrue(self.page.locator("#dropzone").is_visible())

    def test_15_visible_cancel_reset_and_activity_controls(self):
        self.enter_phase("transferring")
        self.page.locator("#clearActivity").click()
        self.assertEqual(self.state()["status"], "transferring")
        self.page.locator("#cancelTransfer").click()
        self.wait_state("cancelled")
        self.page.locator("#resetTransfer").click()
        self.wait_state("ready")
        self.assertEqual(self.state()["progress"], 0)

    def test_16_demo_does_not_post_selected_file(self):
        writes = []
        self.page.on("request", lambda request: writes.append(request.url)
                     if request.method in ("POST", "PUT", "PATCH") else None)
        self.page.locator("#fileInput").set_input_files({
            "name": "private-demo-file.txt", "mimeType": "text/plain", "buffer": b"private contents"
        })
        self.action("start")
        self.wait_state("waiting")
        self.action("accept")
        self.wait_progress()
        self.page.wait_for_timeout(600)
        self.action("cancel")
        self.assertEqual(writes, [], "UI-only demo unexpectedly sends a write request")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default=BASE_URL, help="Running prototype base URL")
    parser.add_argument("--chromium", default=os.environ.get("CHROMIUM_PATH", CHROMIUM))
    args, unittest_args = parser.parse_known_args()
    BASE_URL = args.url
    CHROMIUM = args.chromium
    unittest.main(argv=[__file__, *unittest_args], verbosity=2)
