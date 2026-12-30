import { expect, test } from '@playwright/test';

const teclas = async (page: import('@playwright/test').Page, ...lista: string[]) => {
  for (const tecla of lista) await page.keyboard.press(tecla);
};

test('navega, troca de aba e abre a ajuda só pelo teclado', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Seu treino' })).toBeVisible();
  await teclas(page, 'g', 'c');
  await expect(page).toHaveURL(/#\/calculo/);
  await expect(page.getByRole('tab', { name: 'Táticas' })).toBeVisible();
  await teclas(page, '2');
  await expect(page).toHaveURL(/#\/calculo\/visualizacao/);
  await teclas(page, '?');
  await expect(page.getByRole('dialog')).toContainText('Nesta tela');
  await teclas(page, 'Escape', 'g', 'i');
  await expect(page.getByRole('heading', { name: 'Seu treino' })).toBeVisible();
});

test('cada aba e cada final têm endereço próprio', async ({ page }) => {
  await page.goto('./#/aberturas/armadilhas');
  await expect(page.getByRole('tab', { name: 'Armadilhas' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.goto('./#/finais/lucena');
  await expect(page.getByRole('heading', { name: 'Posição de Lucena' })).toBeVisible();
  await expect(page).toHaveTitle('Finais · Chess Advisor');
});

test('ações da tela: solução, próximo, casas pelo nome e campo do lance', async ({ page }) => {
  await page.goto('./#/calculo');
  await expect(page.getByLabel('Linha completa')).toBeVisible();
  await teclas(page, 's');
  await expect(page.getByRole('status')).toContainText('Solução');
  await teclas(page, 'ArrowRight', 'n');
  await expect(page.getByLabel('Linha completa')).toBeVisible();
  await teclas(page, '/');
  await expect(page.getByLabel('Linha completa')).toBeFocused();
  // Dentro do campo as teclas são texto, não atalhos.
  await teclas(page, 's', 'g', 'i');
  await expect(page.getByLabel('Linha completa')).toHaveValue('sgi');

  await page.goto('./#/notacao/coordenadas');
  const alvo = await page.getByTestId('alvo').innerText();
  await teclas(page, alvo[0], alvo[1]);
  await expect(page.getByTestId('placar')).toContainText('1/1');
});
