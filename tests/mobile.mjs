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
  page.setDefaultTimeout(20000);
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
  assert.ok(
    await page.getByRole("button", { name: "Finalizar rodada" }).isDisabled(),
  );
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
  await ball.fill("12");
  await click("Registrar");
  for (const name of ["Maria", "Você"]) {
    await check(name);
    await click("Confirmar vitória");
  }
  assert.equal(await page.getByText("Confirmado", { exact: true }).count(), 2);
  await page.setViewportSize({ width: 320, height: 740 });
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Finalizar rodada");
  await click("Continuar jogando");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await page.locator(".standing").filter({ hasText: "Por uma bola" }).waitFor();
  await page.getByText("Você • Maria").waitFor();
  const download = page.waitForEvent("download");
  await page.getByText("Baixar imagem").click();
  const png = await download;
  assert.equal(png.suggestedFilename(), "bingo-rodada-1.png");
  if (process.env.BINGO_CAPTURE) await png.saveAs(process.env.BINGO_CAPTURE);
  await page.reload();
  await page.getByText("Você • Maria").waitFor();
  await click("Organizador");
  await click("Nova rodada");
  await page.getByLabel("Regra de vitória").selectOption("full");
  await click("Iniciar do zero");
  await click("Histórico de relatórios (1)");
  await page.locator(".archiveItem").click();
  await page.getByText("Você • Maria").waitFor();
  await click("Voltar ao histórico");
  await click("Voltar");
  await ball.fill("3");
  await click("Registrar");
  await click("Desfazer");
  await click("Jogador");
  await page.getByText("Faltam 24 números").waitFor();
  await click("Entrar no grupo");
  const id = page.getByLabel("Código do grupo");
  const name = page.getByLabel("Seu nome");
  await id.fill("abcd12");
  assert.equal(await id.inputValue(), "ABCD12");
  await name.fill("  ");
  assert.ok(
    await page
      .locator("dialog")
      .getByRole("button", { name: "Entrar no grupo" })
      .isDisabled(),
  );
  await click("Criar novo grupo");
  await name.fill("Lia");
  await click("Criar grupo");
  const url = await page.getByLabel("Link de convite").inputValue();
  assert.match(url, /#[A-Z0-9]{6}$/);
  await click("Fechar");
  await click("2");
  await page.goto(url);
  await id.waitFor();
  assert.equal(await id.inputValue(), url.slice(-6));
  assert.equal(await page.locator("input[type=password]").count(), 0);
  await name.fill("Bruno");
  await click("Entrar no grupo");
  await page.getByText("0 de 24 marcados").waitFor();
  await click("Organizador");
  await page.getByText("Lia", { exact: true }).waitFor();
  await page.getByText("Bruno", { exact: true }).waitFor();
  await click("Jogador");
  await click("Usar foto");
  await page.locator("[type=file]").setInputFiles("public/192.png");
  await page.locator("dialog img").waitFor();
  const inputs = page.locator(".edit input");
  const { demo } = await import("../src/game.ts");
  for (const [i, n] of demo.filter(Boolean).entries())
    await inputs.nth(i).fill(String(n));
  await click("Usar esta cartela e zerar marcas");
  await click("3");
  for (const [player, marked] of [
    ["lia", "2"],
    ["Bruno", "3"],
  ]) {
    await click(url.slice(-6));
    await click("Entrar no grupo");
    await name.fill(player);
    await click("Entrar no grupo");
    await page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page
        .getByRole("button", { name: marked, exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
  }
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText("1 de 24 marcados").waitFor();
  await page.context().setOffline(false);
  await click(url.slice(-6));
  await click("Criar novo grupo");
  await name.fill("Bia");
  await click("Personalizar");
  await page.getByLabel("Bolas na gaiola").fill("10");
  await page
    .getByText("A cartela não pode ter mais números que a gaiola.")
    .waitFor();
  await page.getByLabel("Bolas na gaiola").fill("40");
  await page.getByLabel("Nº na cartela").fill("12");
  await page.getByLabel("Colunas", { exact: true }).fill("4");
  await page.getByLabel("Regra de vitória").selectOption("corners");
  await click("Criar grupo");
  const customURL = await page.getByLabel("Link de convite").inputValue();
  await click("Fechar");
  await page.getByText("0 de 12 marcados").waitFor();
  await click("Organizador");
  await ball.fill("41");
  await page.getByText("Use um número de 1 a 40.").waitFor();
  for (const n of ["1", "4", "9", "12"]) {
    await ball.fill(n);
    await click("Registrar");
  }
  await click("Jogador");
  for (const n of ["1", "4", "9", "12"]) await click(n);
  await click("Gritar bingo!");
  await click("Organizador");
  await check("Bia");
  await click("Confirmar vitória");
  await click("Finalizar rodada");
  await page.getByText("4/12").waitFor();
  const other = await browser.newPage({
    viewport: { width: 375, height: 812 },
  });
  await other.goto(customURL);
  await other.getByLabel("Seu nome").fill("Nina");
  await other
    .locator("dialog")
    .getByRole("button", { name: "Entrar no grupo" })
    .click();
  await other.getByText("0 de 12 marcados").waitFor();
  await other.getByText("Quatro cantos", { exact: true }).waitFor();
  await other.getByRole("button", { name: customURL.slice(-6) }).click();
  await other.getByText("Criar novo grupo").click();
  await other.getByLabel("Seu nome").fill("Leo");
  await other.getByRole("button", { name: "90", exact: true }).click();
  if (process.env.CAPTURE_FORMAT)
    await other.screenshot({ path: "settings.png" });
  await other.getByRole("button", { name: "Criar grupo", exact: true }).click();
  await other.getByLabel("Fechar").click();
  await other.getByText("0 de 15 marcados").waitFor();
  assert.equal(await other.locator(".board button").count(), 15);
  assert.equal(await other.locator(".board .blank").count(), 12);
  assert.ok(
    await other.evaluate(() => document.body.scrollWidth <= innerWidth),
  );
  if (process.env.CAPTURE_FORMAT)
    await other.screenshot({ path: "ticket.png" });
  await click("Continuar jogando");
  await click(customURL.slice(-6));
  await click("Criar novo grupo");
  await name.fill("Nina");
  await click("Personalizar");
  await page.getByLabel("Bolas na gaiola").fill("60");
  await page.getByLabel("Nº na cartela").fill("4");
  await page.getByLabel("Colunas", { exact: true }).fill("2");
  await click("Cadastrar brindes");
  await page.getByLabel("Brinde principal").fill("Cesta");
  await click("Adicionar brinde extra");
  await page.getByLabel("Brinde extra 1").fill("Caneca");
  await page.getByLabel("Ordem dos prêmios").selectOption("before");
  await click("Criar grupo");
  const giftURL = await page.getByLabel("Link de convite").inputValue();
  await click("Fechar");
  const guest = await browser.newPage();
  await guest.goto(giftURL);
  await guest.getByLabel("Seu nome").fill("João");
  await guest
    .locator("dialog")
    .getByRole("button", { name: "Entrar no grupo" })
    .click();
  await guest.getByText("Caneca", { exact: true }).waitFor();
  await guest.close();
  for (const [gift, nums] of [
    ["Caneca", ["1", "2"]],
    ["Cesta", ["3", "4"]],
  ]) {
    await click("Organizador");
    for (const n of nums) {
      await ball.fill(n);
      await click("Registrar");
    }
    await click("Jogador");
    for (const n of nums) await click(n);
    await click("Gritar bingo!");
    assert.equal(await page.locator(".prizePick").count(), 1);
    await page.locator(".prizePick").filter({ hasText: gift }).click();
    await click("Organizador");
    await check("Nina");
    await click("Confirmar vitória");
    await click("Jogador");
  }
  await click("Organizador");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await page.getByText("Nina · 2ª bola").waitFor();
  await page.getByText("Nina · 4ª bola").waitFor();
  await page.getByText("Baixar imagem").waitFor();
  if (process.env.CAPTURE_GIFTS) {
    const download = page.waitForEvent("download");
    await page.getByText("Baixar imagem").click();
    await (await download).saveAs("brindes.png");
  }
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
  await page.getByText("Mochila", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Um prêmio de linha por jogador").waitFor();
  await click("Organizador");
  for (const n of ["1", "2", "3", "4"]) {
    await ball.fill(n);
    await click("Registrar");
  }
  await click("Jogador");
  for (const n of ["1", "2", "3", "4"]) await click(n);
  await click("Gritar bingo!");
  await page.locator(".prizePick").filter({ hasText: "Caneca" }).click();
  await click("Organizador");
  await check("Nina");
  await click("Confirmar vitória");
  await click("Jogador");
  await page.getByText("Limite atingido").waitFor();
  await click("Gritar bingo!");
  assert.equal(await page.locator(".prizePick").count(), 1);
  await page.locator(".prizePick").filter({ hasText: "Mochila" }).click();
  await click("Organizador");
  await check("Nina");
  await click("Confirmar vitória");
  await click("Histórico de relatórios (1)");
  await page.locator(".archiveItem").click();
  await page.getByText("Cesta", { exact: true }).waitFor();
  console.log("Mobile OK");
} finally {
  await browser.close();
  server?.httpServer.close();
}
