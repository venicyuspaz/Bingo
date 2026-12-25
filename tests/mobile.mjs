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
  await click("62");
  await click("Gritar bingo!");
  await click("Organizador");
  const ball = page.getByLabel("Bola sorteada");
  await ball.fill("62");
  assert.ok(await page.getByText("Essa bola já saiu.").isVisible());
  await ball.fill("65");
  await click("Registrar");
  const check = (name) =>
    page
      .locator(".person")
      .filter({ hasText: name })
      .filter({ hasText: "Conferir" })
      .click();
  await check("Carlos");
  await page.getByText("Não saíram: O65").waitFor();
  assert.ok(
    await page.getByRole("button", { name: "Confirmar vitória" }).isDisabled(),
  );
  await click("Recusar pedido");
  for (const name of ["Maria", "Você"]) {
    await check(name);
    await click("Confirmar vitória");
  }
  assert.equal(await page.getByText("Confirmado", { exact: true }).count(), 2);
  await page.setViewportSize({ width: 320, height: 740 });
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Nova rodada");
  await page.getByLabel("Regra de vitória").selectOption("full");
  await click("Iniciar do zero");
  await ball.fill("3");
  await click("Registrar");
  await click("Desfazer");
  await click("Jogador");
  await page.getByText("Faltam 24 números").waitFor();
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
