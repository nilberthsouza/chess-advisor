import { expect, test, type Page } from '@playwright/test';

function vigiar(page: Page) {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  return erros;
}
const semSobra = (page: Page) => page.evaluate(() => document.body.scrollWidth - window.innerWidth);

const ABAS: Record<string, string[]> = {
  notacao: ['Lance → texto', 'Texto → lance', 'Coordenadas', 'Transcrever partida'],
  calculo: ['Táticas', 'Visualização', 'Lances candidatos', 'Trocas'],
  finais: [],
  aberturas: ['Linhas', 'Revisar', 'Armadilhas', 'Temas', 'Quiz', 'Editar'],
  memoria: ['Flash de posição', 'Memorizar partida', 'Sequência de casas'],
  cego: [
    '1. Cor da casa',
    '2. Trajetórias',
    '3. Peças ocultas',
    '4. Lances de cabeça',
    '5. Partida cega',
    '6. Posição de cabeça',
  ],
};

for (const [modulo, abas] of Object.entries(ABAS)) {
  test(`${modulo}: todas as abas abrem sem erro nem rolagem lateral`, async ({ page }) => {
    const erros = vigiar(page);
    await page.goto(`./#/${modulo}`);
    await expect(page.locator('main h1')).toBeVisible();
    for (const aba of abas.length ? abas : [null]) {
      if (aba) await page.getByRole('tab', { name: aba }).click();
      await page.waitForTimeout(300);
      await expect(page.getByText('Carregando')).toHaveCount(0);
      expect(await semSobra(page), `${modulo} ${aba}`).toBeLessThanOrEqual(0);
    }
    expect(erros).toEqual([]);
  });
}

test('coordenadas: o acerto é contado e o histórico persiste', async ({ page }) => {
  await page.goto('./#/notacao');
  await page.getByRole('tab', { name: 'Coordenadas' }).click();
  const grade = (await page.getByRole('group', { name: 'Tabuleiro' }).boundingBox())!;
  expect(grade.width).toBeGreaterThan(270);
  const alvo = await page.getByTestId('alvo').innerText();
  await page.locator(`[data-casa="${alvo}"]`).click();
  await expect(page.getByTestId('placar')).toContainText('1/1');
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText('1 tentativa, 100% de acerto')).toBeVisible();
  await expect(page.getByTestId('sequencia')).toContainText('1');
});

test('cálculo: a solução aparece e o próximo puzzle carrega', async ({ page }) => {
  await page.goto('./#/calculo');
  await page.getByRole('button', { name: 'Mostrar solução' }).click();
  await expect(page.getByRole('status')).toContainText('Solução');
  await page.getByRole('button', { name: 'Avaliar com o motor' }).click();
  await expect(page.getByText(/^Avaliação:|para as (brancas|pretas)\./)).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByLabel('Linha completa')).toBeVisible();
});

test('aberturas: responde com o repertório semeado', async ({ page }) => {
  await page.goto('./#/aberturas/revisar');
  await page.getByLabel('Seu lance').fill('c6');
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.getByRole('status')).toContainText('Certo: c6');
});

test('cego: o motor responde ao lance do usuário', async ({ page }) => {
  await page.goto('./#/cego');
  await page.getByRole('tab', { name: '5. Partida cega' }).click();
  await page.getByLabel('Seu lance').fill('e4');
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.getByRole('status')).toContainText('O computador jogou', { timeout: 20_000 });
});

test('finais: o motor defende depois de um lance', async ({ page }) => {
  await page.goto('./#/finais');
  await page.getByLabel('Seu lance').fill('Qd4+');
  await page.getByRole('button', { name: 'Responder' }).click();
  await expect(page.getByRole('status')).toContainText(/Bom lance|deixou escapar/, {
    timeout: 20_000,
  });
});

test('funciona offline depois da primeira visita', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(
      () =>
        page.evaluate(async () =>
          Boolean(await caches.match(new URL('data/puzzles.json', location.href))),
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'Cálculo' }).first().click();
  await expect(page.getByLabel('Linha completa')).toBeVisible();
});

test('nada estoura a largura em telas pequenas, deitadas e grandes', async ({ page }) => {
  test.setTimeout(120_000);
  const rotas = ['', 'notacao/coordenadas', 'calculo', 'finais', 'aberturas/editar'];
  rotas.push('memoria', 'cego/partida-cega', 'tabuleiro', 'dados');
  for (const [width, height] of [
    [320, 568],
    [740, 360],
    [900, 700],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    for (const rota of rotas) {
      // Carga limpa: não medir a tela anterior enquanto o módulo novo chega.
      await page.goto('about:blank');
      await page.goto(`./#/${rota}`);
      await page.waitForTimeout(400);
      expect(await semSobra(page), `${rota} ${width}x${height}`).toBeLessThanOrEqual(0);
      const tabuleiro = page.locator('main .tabuleiro, main .grade').first();
      if (await tabuleiro.count()) {
        const caixa = (await tabuleiro.boundingBox())!;
        expect(caixa.width, `tabuleiro ${rota} ${width}`).toBeGreaterThan(250);
      }
    }
  }
});

test('aberturas: escolher a linha, estudar e treinar até o fim', async ({ page }) => {
  await page.goto('./#/aberturas');
  await page.getByRole('link', { name: /^Troca Estrutura/ }).click();
  await expect(page.getByRole('heading', { name: 'Caro-Kann: Troca' })).toBeVisible();
  await page.getByRole('button', { name: 'Treinar esta linha' }).click();
  const lances = ['c6', 'd5', 'cxd5', 'Nc6', 'Nf6', 'Bg4', 'Qd7', 'e6'];
  for (const lance of lances) {
    await page.getByLabel('Seu lance').fill(lance);
    await page.getByLabel('Seu lance').press('Enter');
  }
  await expect(page.getByRole('status')).toContainText('Linha completa, sem erros!');
  await expect(page.getByRole('status')).toHaveClass(/bom/);
  await expect(page.locator('.selo')).toHaveText('✓ Acertou!');
});

test('memória usa as mesmas peças do tabuleiro', async ({ page }) => {
  await page.goto('./#/memoria');
  await page.locator('main [data-atalho="n"]').click();
  // Depois do tempo de memorização vêm a paleta e a grade para remontar.
  await expect(page.locator('.teclado piece')).toHaveCount(12, { timeout: 20_000 });
  await page.locator('.grade [data-casa="e4"]').click();
  const imagem = await page
    .locator('.grade piece')
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(imagem).toContain('svg');
});
