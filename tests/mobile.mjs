import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = process.env.BINGO_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4198 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(process.env.BINGO_URL || "http://127.0.0.1:4198/");
  page.setDefaultTimeout(20000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const dialog = page.locator("dialog");
  const submit = () =>
    dialog.getByRole("button", { name: "Criar grupo", exact: true }).click();
  const ball = page.getByLabel("Bola sorteada");
  const check = (name) =>
    page
      .locator(".person")
      .filter({ hasText: name })
      .filter({ hasText: "Conferir" })
      .click();
  const name = page.getByLabel("Seu nome");
  const home = async () => {
    await page.getByRole("button", { name: "Entrar como jogador" }).waitFor();
    assert.equal(await page.getByRole("button").count(), 2);
    assert.equal(await page.locator(".board,.roles").count(), 0);
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
  };
  await home();
  if (process.env.CAPTURE_HOME) await page.screenshot({ path: "inicio.png" });
  await page.setViewportSize({ width: 320, height: 640 });
  await home();
  await click("Entrar como jogador");
  assert.equal(await dialog.locator("input").count(), 2);
  assert.equal(await dialog.locator("select").count(), 0);
  await page.getByLabel("Código do grupo").fill("abc123");
  await name.fill("  ");
  assert.ok(
    await dialog.getByRole("button", { name: "Entrar no grupo" }).isDisabled(),
  );
  await name.fill("Bia");
  await click("Entrar no grupo");
  await page.getByText("Jogador · Bia").waitFor();
  assert.equal(await page.locator(".host").count(), 0);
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
  await page.context().setOffline(false);
  await click("Início");
  await home();
  await click("Criar grupo");
  await name.fill("Lia");
  await click("Personalizar");
  await page.getByLabel("Bolas na gaiola").fill("10");
  await page
    .getByText("A cartela não pode ter mais números que a gaiola.")
    .waitFor();
  await page.getByLabel("Bolas na gaiola").fill("60");
  await page.getByLabel("Nº na cartela").fill("4");
  await page.getByLabel("Colunas", { exact: true }).fill("2");
  await click("Cadastrar brindes");
  await page.getByLabel("Brinde principal").fill("Cesta");
  await click("Adicionar brinde extra");
  await page.getByLabel("Brinde extra 1").fill("Caneca");
  await page.getByLabel("Ordem dos prêmios").selectOption("before");
  await submit();
  const url = await page.getByLabel("Link de convite").inputValue();
  const code = new URL(url).hash.slice(1, 7);
  await click("Abrir painel");
  await page.getByText("Jogadores · 0").waitFor();
  assert.equal(await page.locator(".board").count(), 0);
  await click("Início");
  await home();
  await click("Criar grupo");
  await page.getByText("Retomar grupo criado neste navegador").click();
  await click("Grupo " + code + " · Lia");
  await page.getByText("Administrador · Lia").waitFor();
  const join = async (tab) => {
    await tab.goto(url);
    await tab.getByLabel("Código do grupo").waitFor();
    assert.equal(await tab.getByLabel("Código do grupo").inputValue(), code);
    await tab.getByLabel("Seu nome").fill("Nina");
    await tab
      .getByRole("button", { name: "Entrar no grupo", exact: true })
      .click();
    await tab.getByText("Caneca", { exact: true }).waitFor();
    assert.equal(await tab.locator(".host,.roles").count(), 0);
  };
  const guest = await browser.newPage();
  await join(guest);
  await guest.close();
  const player = await page.context().newPage();
  await join(player);
  const play = (n) =>
    player.getByRole("button", { name: n, exact: true }).click();
  await page.getByText("Jogadores · 1").waitFor();
  await ball.fill("61");
  await page.getByText("Use um número de 1 a 60.").waitFor();
  async function draw(nums) {
    for (const n of nums) {
      await ball.fill(n);
      await click("Registrar");
    }
  }
  async function win(gift) {
    await play("Gritar bingo!");
    await player.locator(".prizePick").filter({ hasText: gift }).click();
    await check("Nina");
    await click("Confirmar vitória");
    await player
      .locator(".giftItem")
      .filter({ hasText: gift })
      .filter({ hasText: "Nina" })
      .waitFor();
  }
  await draw(["1", "2"]);
  await ball.fill("2");
  await page.getByText("Essa bola já saiu.").waitFor();
  await play("1");
  await play("2");
  await win("Caneca");
  await draw(["3", "4"]);
  await play("3");
  await play("4");
  await win("Cesta");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await player.getByText("Nina · 4ª bola").waitFor();
  assert.equal(
    await player.getByText("Abrir painel do organizador").count(),
    0,
  );
  await page.getByText("Baixar imagem").waitFor();
  const download = page.waitForEvent("download");
  await page.getByText("Baixar imagem").click();
  assert.equal((await download).suggestedFilename(), "bingo-rodada-1.png");
  await page.reload();
  await click("Nova rodada");
  await page.getByLabel("Brinde principal").fill("Mochila");
  await click("Adicionar brinde extra");
  await page.getByLabel("Brinde extra 2").fill("Livro");
  const repeat = page.getByRole("switch", {
    name: "Permitir ganhar em outra linha",
  });
  assert.equal(await repeat.getAttribute("aria-checked"), "true");
  await repeat.click();
  await page.getByLabel("Ordem dos prêmios").selectOption("parallel");
  await click("Iniciar do zero");
  await player.getByText("Um prêmio de linha por jogador").waitFor();
  await draw(["1", "2", "3", "4"]);
  for (const n of ["1", "2", "3", "4"]) await play(n);
  await win("Caneca");
  await player.getByText("Limite atingido").waitFor();
  await win("Mochila");
  await click("Histórico de relatórios (1)");
  await page.locator(".archiveItem").click();
  await page.getByText("Cesta", { exact: true }).waitFor();
  console.log("Mobile OK");
} finally {
  await browser.close();
  server?.httpServer.close();
}
