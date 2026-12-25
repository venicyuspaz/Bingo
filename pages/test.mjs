import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFileSync } from "node:fs";

const live = process.env.PAGES_URL;
const target = readFileSync(
  new URL("../docs/destino.js", import.meta.url),
  "utf8",
).match(/"(https:[^"]+)"/)[1];
const local = live
  ? null
  : await preview({
      build: { outDir: "docs" },
      preview: { host: "127.0.0.1", port: 4219 },
    });
const base = live || local.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ hasTouch: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) =>
    route.request().method() === "GET" ? route.continue() : route.abort(),
  );
  await p.goto(base + "landing/");
  await expect(p.locator(".landingHero h1")).toContainText(
    "Cartela no celular",
  );
  for (const width of [320, 375, 412, 768, 1280]) {
    await p.setViewportSize({ width, height: 850 });
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p
        .locator(".landing a,.landing h1,.landing p,.landing button")
        .evaluateAll((elements) =>
          elements
            .filter(
              (n) =>
                n.getBoundingClientRect().left < -1 ||
                n.getBoundingClientRect().right > innerWidth + 1,
            )
            .map((n) => n.textContent),
        ),
    ).toEqual([]);
  }
  await p.getByRole("button", { name: "62", exact: true }).tap();
  await expect(p.locator(".sampleTip")).toContainText("Bingo!");
  for (const [action, title] of [
    ["entrar", "Entrar no grupo"],
    ["criar", "Criar grupo"],
  ]) {
    const url = target + "?acao=" + action;
    const links = p.locator('a[href="' + url + '"]');
    await expect(links).toHaveCount(2);
    if (live) {
      await links.first().click();
      await expect(p.locator("dialog h2")).toHaveText(title, {
        timeout: 15000,
      });
      await p.goto(base);
    }
    console.log("OK", action);
  }
  await p.locator('a[href="./demo.html"]').click();
  await expect(p.locator(".startCard")).toHaveCount(2);
  expect(errors).toEqual([]);
  console.log("OK", base, "demo, cartela, larguras");
} finally {
  await browser.close();
  local?.httpServer.close();
}
