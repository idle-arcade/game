import assert from "node:assert/strict";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath, URL } from "node:url";
import { chromium } from "playwright";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

test("DartBoard throws once at pointer-down and retains keyboard and reload behavior", async () => {
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL("../", import.meta.url)),
    plugins: [
      react(),
      {
        name: "dart-test",
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url !== "/dart-test") return next();
            res.setHeader("Content-Type", "text/html");
            res.end(
              await server.transformIndexHtml(
                req.url,
                `
      <main id="root"></main>
      <script type="module">
        import React, { useState } from "react";
        import { createRoot } from "react-dom/client";
        import { ZERO_LEVELS } from "@idle-arcade/backend/shared";
        import { DartBoard } from "/src/features/darts/DartBoard.tsx";
        import "/src/i18n/index.ts";

        window.throws = [];
        function Harness() {
          const [dartsLeft, setDartsLeft] = useState(3);
          return React.createElement(DartBoard, {
            game: {
              status: "running", levels: ZERO_LEVELS, dartsLeft, maxDarts: 3,
              reloading: dartsLeft === 0, reloadMs: 500,
              targets: [{ id: 42, x: 0, y: 0 }], targetRadius: 12,
              throwDart(id) {
                window.throws.push(id ?? "board");
                setDartsLeft(dartsLeft - 1);
                if (dartsLeft === 1) setTimeout(() => setDartsLeft(3), 500);
              }
            }
          });
        }
        createRoot(document.querySelector("#root")).render(React.createElement(Harness));
      </script>
      <style>svg { width: 240px; display: block; }</style>
          `,
              ),
            );
          });
        },
      },
    ],
    server: { host: "127.0.0.1", port: 0 },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
    const page = await browser.newPage({ hasTouch: true });
    await page.goto(new URL("/dart-test", server.resolvedUrls.local[0]).href);
    const target = page.locator('circle[fill="#f87171"]');
    await target.waitFor({ state: "visible" });
    const { x, y, width, height } = await target.boundingBox();
    const center = { x: x + width / 2, y: y + height / 2 };
    const log = () => page.evaluate(() => globalThis.throws);

    const drags = [];
    for (const releaseX of [center.x + 40, center.x + 260]) {
      await page.mouse.move(center.x, center.y);
      await page.mouse.down();
      const pressed = await log();
      await page.mouse.move(releaseX, center.y);
      await page.mouse.up();
      drags.push({ pressed, released: await log() });
    }
    assert.deepEqual(drags, [
      { pressed: [42], released: [42] },
      { pressed: [42, 42], released: [42, 42] },
    ]);

    await page.mouse.click(center.x, center.y, { button: "right" });
    assert.deepEqual(await log(), [42, 42]);
    await page.touchscreen.tap(center.x, center.y);
    assert.deepEqual(await log(), [42, 42, 42]);

    const keyboard = page.getByRole("button");
    assert.equal(await keyboard.isDisabled(), true);
    await page.mouse.click(center.x + 40, center.y);
    assert.deepEqual(await log(), [42, 42, 42]);
    await page.waitForFunction(() => !globalThis.document.querySelector("button").disabled);

    await page.keyboard.press("Tab");
    assert.equal(
      await keyboard.evaluate((button) => button === globalThis.document.activeElement),
      true,
    );
    await page.keyboard.press("Enter");
    await page.mouse.click(center.x + 40, center.y);
    assert.deepEqual(await log(), [42, 42, 42, "board", "board"]);
  } finally {
    await browser?.close();
    await server.close();
  }
});
