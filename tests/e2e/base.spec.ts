import { expect, test } from '@playwright/test';

test('mostra o tabuleiro, aceita um lance e não estoura a largura', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('./#/tabuleiro');
  const caixa = (await page.getByTestId('tabuleiro').boundingBox())!;
  const casa = (coluna: number, fileira: number) => ({
    x: caixa.x + ((coluna + 0.5) * caixa.width) / 8,
    y: caixa.y + ((8 - fileira + 0.5) * caixa.height) / 8,
  });
  for (const ponto of [casa(4, 2), casa(4, 4)]) await page.mouse.click(ponto.x, ponto.y);
  await expect(page.getByTestId('lances')).toHaveText('1. e4');
  const sobra = await page.evaluate(() => document.body.scrollWidth - window.innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
  expect(erros).toEqual([]);
});

test('navega entre os módulos', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('navigation').getByRole('link', { name: 'Xadrez cego' }).click();
  await expect(page.getByRole('heading', { name: 'Xadrez cego' })).toBeVisible();
});
