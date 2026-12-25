import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = process.env.BINGO_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4198 } });
const channel = process.env.BINGO_BROWSER || "chrome";
const browser = await chromium.launch({ channel });
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  const errors = [];
  context.on("page", (tab) => tab.on("pageerror", (e) => errors.push(e.message)));
  const page = await context.newPage();
  await page.goto(process.env.BINGO_URL || server.resolvedUrls.local[0]);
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
    await dialog
      .getByRole("button", { name: "Solicitar entrada" })
      .isDisabled(),
  );
  await name.fill("Bia");
  await click("Solicitar entrada");
  await page.getByText(/Grupo não encontrado/).waitFor();
  assert.equal(await page.locator(".board").count(), 0);
  await click("Fechar");
  await home();
  await click("Criar grupo");
  await name.fill("Lia");
  const title = "Família Paz & Amigos";
  await page
    .getByLabel("Nome do grupo (opcional)")
    .fill("  Família  Paz & Amigos ");
  assert.equal(await dialog.locator(".settings").count(), 0);
  assert.equal(await dialog.getByText("Regra de vitória").count(), 0);
  assert.equal(await dialog.locator(".editGifts").count(), 0);
  await submit();
  const url = await page.getByLabel("Link de convite").inputValue();
  assert.equal(new URL(url).searchParams.has("format"), false);
  const code = new URL(url).hash.slice(1, 7);
  await click("Abrir painel");
  await page.getByText("Configurar jogada 1").waitFor();
  assert.equal(await page.locator(".board").count(), 0);
  await click("Início");
  await home();
  await click("Criar grupo");
  await page.getByText("Retomar grupo criado neste navegador").click();
  await click(title + " · " + code + " · Lia");
  await page.getByText("Administrador · Lia").waitFor();
  const join = async (tab) => {
    await tab.goto(url);
    await tab.getByRole("heading", { name: title }).waitFor();
    await tab.getByLabel("Código do grupo").waitFor();
    assert.equal(await tab.getByLabel("Código do grupo").inputValue(), code);
    await tab.getByLabel("Seu nome").fill("Nina");
    await tab
      .getByRole("button", { name: "Solicitar entrada", exact: true })
      .click();
    assert.ok(
      await tab.getByLabel("Código do grupo").evaluate((el) => el.readOnly),
    );
  };
  const guest = await browser.newPage();
  await join(guest);
  await guest.getByText(/Grupo não encontrado/).waitFor();
  assert.equal(await guest.locator(".board").count(), 0);
  await guest.close();
  const player = await context.newPage();
  const ask = async () => {
    await player.goto(url);
    await player.getByLabel("Seu nome").fill("Nina");
    await player.getByRole("button", { name: "Solicitar entrada" }).click();
    await player.getByText("Aguardando aprovação").waitFor();
    await player.getByRole("heading", { name: title }).waitFor();
    assert.equal(await player.locator(".board,.host").count(), 0);
    await page.getByText("Pedidos de entrada · 1").waitFor();
    assert.equal(await page.locator(".host .person").count(), 0);
  };
  await ask();
  await player.reload();
  await player.getByText("Aguardando aprovação").waitFor();
  await click("Recusar");
  await player.getByText("Entrada recusada").waitFor();
  assert.equal(await player.locator(".board").count(), 0);
  await player.getByText("Voltar ao início").click();
  await ask();
  await player.getByText("Cancelar pedido").click();
  await page.getByText("Pedidos de entrada · 1").waitFor({ state: "hidden" });
  await ask();
  await click("Aprovar");
  await player.getByText("Preparando a jogada").waitFor();
  await click("Personalizar");
  await page.getByLabel("Bolas na gaiola").fill("10");
  await page
    .getByText("A cartela não pode ter mais números que a gaiola.")
    .waitFor();
  await page.getByLabel("Bolas na gaiola").fill("60");
  await page.getByLabel("Nº na cartela").fill("4");
  await page.getByLabel("Colunas", { exact: true }).fill("2");
  const principal = page.getByLabel("Brinde principal");
  const firstExtra = page.getByLabel("Brinde extra 1");
  await page.getByLabel("Objetivo da jogada").selectOption("row");
  await principal.fill("Chocolate");
  await click("Iniciar jogada");
  await player.getByText("Chocolate", { exact: true }).waitFor();
  await click("Editar jogada");
  assert.equal(await principal.inputValue(), "Chocolate");
  assert.equal(await page.getByLabel("Objetivo da jogada").inputValue(), "row");
  await click("Sequencial");
  await page.getByLabel("Brinde principal").fill("Cesta");
  await page.getByLabel("Brinde extra 1").fill("Caneca");
  await page.getByLabel("Ordem dos prêmios").selectOption("before");
  await click("Iniciar jogada");
  await player.getByText("Caneca", { exact: true }).waitFor();
  await player.reload();
  await player.getByText("Jogador · Nina").waitFor();
  await player.getByRole("heading", { name: title }).waitFor();
  assert.equal(await player.locator(".host,.roles").count(), 0);
  await player.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await player.reload();
  await player.getByText("0 de 4 marcados").waitFor();
  await context.setOffline(false);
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
  const numbers = await player.locator(".board button").allTextContents();
  assert.equal(new Set(numbers).size, 4);
  await draw(numbers.slice(0, 2));
  await ball.fill(numbers[1]);
  await page.getByText("Essa bola já saiu.").waitFor();
  for (const n of numbers.slice(0, 2)) await play(n);
  await win("Caneca");
  await draw(numbers.slice(2));
  for (const n of numbers.slice(2)) await play(n);
  await win("Cesta");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await player.getByText("Nina · 4ª bola").waitFor();
  await player.locator(".report").getByText(title, { exact: true }).waitFor();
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
  assert.equal(await principal.inputValue(), "");
  assert.equal(await firstExtra.inputValue(), "");
  await firstExtra.fill("Caneca");
  await page.getByLabel("Brinde principal").fill("Mochila");
  await click("Adicionar brinde extra");
  await page.getByLabel("Brinde extra 2").fill("Livro");
  const repeat = page.getByRole("switch", {
    name: "Permitir ganhar em outra linha",
  });
  assert.equal(await repeat.getAttribute("aria-checked"), "true");
  await repeat.click();
  await click("Simultânea");
  await click("Iniciar jogada");
  await player.getByText("Um prêmio de linha por jogador").waitFor();
  await draw(numbers);
  for (const n of numbers) await play(n);
  await win("Caneca");
  await player.getByText("Limite atingido").waitFor();
  await win("Mochila");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await click("Nova rodada");
  await click("Mista");
  assert.equal(await page.getByLabel("Brinde extra 2").inputValue(), "");
  await principal.fill("Mochila");
  await firstExtra.fill("Caneca");
  await page.getByLabel("Brinde extra 2").fill("Livro");
  await page.getByLabel("Objetivo do extra 2").selectOption("col");
  await page.getByLabel("Etapa do principal").selectOption("2");
  await page.getByLabel("Etapa do extra 1").selectOption("1");
  await page.getByLabel("Etapa do extra 2").selectOption("1");
  await repeat.click();
  await click("Iniciar jogada");
  await player.getByText("Jogada 3 · Etapa 1").waitFor();
  await draw(numbers);
  for (const n of numbers) await play(n);
  await win("Caneca");
  await play("Gritar bingo!");
  assert.equal(await player.locator(".prizePick").count(), 1);
  assert.equal(
    await player.locator(".prizePick").filter({ hasText: "Mochila" }).count(),
    0,
  );
  await play("Fechar");
  await win("Livro");
  await player.getByText("Jogada 3 · Etapa 2").waitFor();
  await win("Mochila");
  await click("Finalizar rodada");
  await click("Encerrar e salvar relatório");
  await page
    .locator(".report")
    .getByText("Etapa 2 · Principal · Cartela cheia", { exact: true })
    .waitFor();
  await click("Nova rodada");
  await click("90");
  await click("Simples");
  await page.getByLabel("Objetivo da jogada").selectOption("row");
  await click("Iniciar jogada");
  await player.getByText("0 de 15 marcados").waitFor();
  await page.getByText("Jogadores · 1").waitFor();
  await testFamily();
  await click("Histórico de relatórios (3)");
  await page.locator(".archiveItem").last().click();
  await page.getByText("Cesta", { exact: true }).waitFor();
  async function testFamily() {
    const cells = player.locator(".board button");
    const nina = await cells.allTextContents();
    await cells.first().click();
    async function askFor(name) {
      await play("Adicionar jogador");
      await player.getByLabel("Nome do novo jogador").fill(name);
      await play("Pedir aprovação");
      await page.getByText("Mesmo celular de Nina").waitFor();
    }
    await askFor("Beto");
    await click("Recusar");
    await player.getByText("Beto · Entrada recusada").waitFor();
    await play("Dispensar");
    await askFor("Leo");
    assert.equal(
      await player.getByRole("button", { name: "Cartela de Leo" }).count(),
      0,
    );
    await click("Aprovar");
    await page.getByText("Jogadores · 2").waitFor();
    await page.locator(".sharedBadge").getByText(/Nina/).waitFor();
    await play("Cartela de Leo");
    await player.getByText("0 de 15 marcados").waitFor();
    assert.notDeepEqual(await cells.allTextContents(), nina);
    await cells.last().click();
    await player.reload();
    await player.getByText("Jogador · Leo").waitFor();
    await player.getByText("1 de 15 marcados").waitFor();
    await play("Cartela de Nina");
    assert.deepEqual(await cells.allTextContents(), nina);
    assert.equal(await cells.first().getAttribute("aria-pressed"), "true");
    assert.equal(await cells.last().getAttribute("aria-pressed"), "false");
  }
  assert.deepEqual(errors, []);
  console.log("Mobile OK", channel);
} finally {
  await browser.close();
  server?.httpServer.close();
}
