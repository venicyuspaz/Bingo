import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = process.env.BINGO_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4198 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  await page.goto(process.env.BINGO_URL || "http://127.0.0.1:4198/");
  page.setDefaultTimeout(4000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("62");
  await page.getByText("Bingo!", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Bingo!", { exact: true }).waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Desfazer marca");
  await click("Criar ou entrar");
  await click("Criar novo grupo");
  assert.match(page.url(), /#[A-Z0-9]{6}$/);
  await click("Usar foto");
  await page.locator("[type=file]").setInputFiles("public/192.png");
  await page.locator("dialog img").waitFor();
  const inputs = page.locator(".edit input");
  const { demo } = await import("../src/game.ts");
  for (const [i, n] of demo.filter(Boolean).entries())
    await inputs.nth(i).fill(String(n));
  await click("Usar esta cartela e zerar marcas");
  await click("3");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("1 de 24 marcados").waitFor();
  console.log("Mobile OK");
} finally {
  await browser.close();
  server?.httpServer.close();
}
