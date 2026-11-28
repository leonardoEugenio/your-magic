import { expect, type Locator, type Page } from "@playwright/test";

// O boneco do jogador fica preso à tela (be13): em vez de estar DENTRO da
// célula do centro, ele está desenhado SOBRE ela. Espera o deslize terminar e
// confere que os dois ocupam o mesmo quadrado (a menos de 2 px).
export async function expectSelfOnCell(page: Page, cell: Locator) {
  const self = page.locator('[data-player="self"]');
  await expect(self).toBeVisible();
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([self.boundingBox(), cell.boundingBox()]);
      if (!a || !b) return Infinity;
      return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height));
    })
    .toBeLessThan(2);
}
