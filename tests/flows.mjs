import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const url = process.env.BINGO_URL;
const server = url
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4216 },
    });
const channel = process.env.BINGO_BROWSER || "chrome";
const browser = await chromium.launch({ channel });
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => button(p, name).click();
const failures = [];
async function scenario(title, test) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 680 },
    hasTouch: true,
    locale: "pt-BR",
    reducedMotion: "reduce",
  });
  const errors = [];
  context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
  context.setDefaultTimeout(15000);
  try {
    const admin = await context.newPage();
    await admin.goto(url || server.resolvedUrls.local[0]);
    await click(admin, "Criar grupo");
    await admin.getByLabel("Seu nome").fill("Ana");
    await click(admin.locator("dialog"), "Criar grupo");
    const link = await admin.getByLabel("Link de convite").inputValue();
    await click(admin, "Abrir painel");
    await test(admin, async () => {
      const p = await context.newPage();
      await p.goto(link);
      await p.getByLabel("Seu nome").fill("Nina");
      await click(p, "Solicitar entrada");
      await click(admin, "Aprovar");
      await p.getByText("Jogador · Nina").waitFor();
      return p;
    });
    expect(errors).toEqual([]);
    console.log("OK", channel, title);
  } catch (e) {
    failures.push(title);
    console.error(title, errors, e.message);
  } finally {
    await context.close();
  }
}
async function fits(page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}
async function draw(a, n) {
  await a.getByLabel("Bola sorteada").fill(String(n));
  await click(a, "Registrar");
}
async function tiny(a, join) {
  await click(a, "Personalizar");
  await a.getByLabel("Nº na cartela").fill("2");
  await a.getByLabel("Colunas", { exact: true }).fill("2");
  await a.getByLabel("Bolas na gaiola").fill("2");
  await a.getByLabel("Brinde principal").fill("Cesta");
  await click(a, "Iniciar jogada");
  const p = await join();
  await click(p, "Adicionar jogador");
  await p.getByLabel("Nome do novo jogador").fill("Ivo");
  await click(p, "Pedir aprovação");
  await click(a, "Aprovar");
  await button(p, "Cartela de Ivo").waitFor();
  return p;
}
async function claim(p) {
  await click(p, "1");
  await click(p, "2");
  await click(p, "Gritar bingo!");
  await p.locator(".prizePick").click();
}
const audit = (a, name) =>
  a
    .locator(".person")
    .filter({ hasText: name })
    .filter({ hasText: "Conferir" })
    .click();
try {
  await scenario(
    "Conferência preservada enquanto outra cartela muda",
    async (a, join) => {
      const p = await tiny(a, join);
      await draw(a, 1);
      await draw(a, 2);
      await claim(p);
      await audit(a, "Nina");
      await click(p, "Cartela de Ivo");
      await claim(p);
      await click(a, "Confirmar vitória");
      await expect(a.locator(".giftItem")).toContainText("Nina");
      await audit(a, "Ivo");
      await expect(button(a, "Confirmar vitória")).toBeDisabled();
      await click(a, "Recusar pedido");
      await expect(button(a, "Finalizar rodada")).toBeEnabled();
    },
  );
  await scenario(
    "Pedido durante a prévia impede o encerramento",
    async (a, join) => {
      const p = await tiny(a, join);
      await draw(a, 1);
      await draw(a, 2);
      await click(a, "Finalizar rodada");
      await claim(p);
      await expect(button(a, "Encerrar e salvar relatório")).toBeDisabled();
      await click(a, "Continuar jogando");
      await audit(a, "Nina");
      await click(a, "Confirmar vitória");
    },
  );
  await scenario(
    "Marcação errada, bola posterior, recusa, correção e relatório",
    async (a, join) => {
      const p = await tiny(a, join);
      for (const invalid of ["0", "-1", "1.5", "21", "1a"]) {
        await a.getByLabel("Bola sorteada").fill(invalid);
        await expect(button(a, "Registrar")).toBeDisabled();
      }
      await draw(a, 1);
      await click(a, "Desfazer");
      await expect(a.getByText("0 de 2 bolas")).toBeVisible();
      await draw(a, 1);
      await claim(p);
      await expect(button(a, "Finalizar rodada")).toBeDisabled();
      await expect(button(a, "Desfazer")).toBeDisabled();
      await draw(a, 2);
      await audit(a, "Nina");
      await expect(a.getByText("Bingo inválido")).toBeVisible();
      await expect(button(a, "Confirmar vitória")).toBeDisabled();
      await click(a, "Recusar pedido");
      await click(p, "Desfazer marca");
      await click(p, "Limpar");
      await click(p, "Limpar marcações");
      await expect(p.getByText("0 de 2 marcados")).toBeVisible();
      await claim(p);
      await audit(a, "Nina");
      await click(a, "Confirmar vitória");
      await click(a, "Finalizar rodada");
      await click(a, "Encerrar e salvar relatório");
      await expect(p.getByText("Nina · 2ª bola")).toBeVisible();
      await fits(p);
    },
  );
  await scenario(
    "Vitórias reais em 75, 80, 60 e 90 bolas sem recriar o grupo",
    async (a, join) => {
      let p;
      for (const [model, rule, indices] of [
        ["75", "diagonal", [0, 6, 17, 23]],
        ["80", "corners", [0, 3, 12, 15]],
        ["60", "col", [0, 5, 10, 15]],
        ["90", "double", [0, 1, 2, 3, 4, 10, 11, 12, 13, 14]],
      ]) {
        if (p) await click(a, "Nova rodada");
        await click(a, model);
        await a.getByLabel("Objetivo da jogada").selectOption(rule);
        await click(a, "Iniciar jogada");
        p ??= await join();
        const cells = p.locator(".board button");
        await expect(cells).toHaveCount(
          { 75: 24, 80: 16, 60: 20, 90: 15 }[model],
        );
        await fits(p);
        const values = await cells.allTextContents();
        for (const i of indices) {
          await draw(a, values[i]);
          await cells.nth(i).click();
        }
        await expect(p.locator(".hero h2")).toHaveText("Bingo!");
        await click(p, "Gritar bingo!");
        await audit(a, "Nina");
        await fits(a);
        await expect(a.getByText("Bingo válido")).toBeVisible();
        await click(a, "Confirmar vitória");
        await click(a, "Finalizar rodada");
        await click(a, "Encerrar e salvar relatório");
        await expect(p.locator(".report .ribbon h2")).toHaveText("Nina");
      }
    },
  );
  await scenario(
    "Seletores, centro livre, teclado e larguras de tela",
    async (a) => {
      await click(a, "75");
      const free = a.getByRole("switch", { name: /Centro livre/ });
      await free.focus();
      await a.keyboard.press("Space");
      await expect(free).toHaveAttribute("aria-checked", "false");
      await expect(a.getByText(/25 números/)).toBeVisible();
      for (const width of [320, 375, 412, 1280]) {
        await a.setViewportSize({ width, height: 800 });
        for (const model of ["60", "75", "80", "90", "Personalizar"]) {
          await click(a, model);
          await click(a, "Mista");
          await fits(a);
          expect(
            await a
              .locator("select")
              .evaluateAll((els) =>
                els.every(
                  (el) =>
                    getComputedStyle(el).backgroundImage.includes("svg") &&
                    el.clientHeight >= 40,
                ),
              ),
          ).toBeTruthy();
        }
      }
    },
  );
} finally {
  await browser.close();
  server?.httpServer.close();
}
if (failures.length) throw Error(failures.join(", "));
