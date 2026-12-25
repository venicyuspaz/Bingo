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
  await expect(p.locator('a[href="./demo.html"]')).toHaveCount(0);
  const video = p.locator("#video");
  await expect(video).toHaveJSProperty("paused", true);
  for (const width of [375, 1280]) {
    await p.setViewportSize({ width, height: 812 });
    await p.getByRole("button", { name: /Ver vídeo/ }).tap();
    await expect(video).toBeInViewport({ ratio: 0.98 });
    await expect.poll(() => video.evaluate(v => v.currentTime), { timeout: 20000 }).toBeGreaterThan(0.15);
    await expect(video).toHaveJSProperty("duration", 58);
    await video.evaluate(v => { v.currentTime = 44; });
    await expect.poll(() => video.evaluate(v => v.currentTime), { timeout: 20000 }).toBeGreaterThan(44.15);
    await video.evaluate(v => { v.pause(); v.currentTime = 0; });
  }
  console.log("OK vídeo de 58 s, reprodução e avanço");
  await p.getByRole("button", { name: "62", exact: true }).tap();
  await expect(p.locator(".sampleTip")).toContainText("Bingo!");
  const links = p.getByRole("link", { name: "Vamos jogar", exact: true });
  await expect(links).toHaveCount(3);
  await expect(p.locator(".landingActions a")).toHaveCount(1);
  await expect(p.locator('a[href*="acao="]')).toHaveCount(0);
  for (const link of await links.all()) await expect(link).toHaveAttribute("href", target);
  if (live) {
    await p.locator(".landingActions a").click();
    await expect(p.locator(".startCard")).toHaveCount(2);
    await expect(p.locator("dialog[open]")).toHaveCount(0);
    for (const [label, title] of [
      ["Entrar como jogador", "Entrar no grupo"],
      ["Criar grupo", "Criar grupo"],
    ]) {
      await p.getByRole("button", { name: label, exact: true }).click();
      await expect(p.locator("dialog h2")).toHaveText(title);
      await p.getByRole("button", { name: "Fechar" }).click();
    }
    await p.goto(base);
  }
  expect(errors).toEqual([]);
  console.log("OK", base, "cartela, larguras");
} finally {
  await browser.close();
  local?.httpServer.close();
}
