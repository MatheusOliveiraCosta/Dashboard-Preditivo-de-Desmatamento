import { expect, test } from '@playwright/test'

const TELAS = [
  { rota: '/', nome: 'Visão Geral', conteudo: 'Histórico de Desmatamento' },
  { rota: '/correlacao-climatica', nome: 'Correlação Climática', conteudo: 'Correlação Climática' },
  { rota: '/projecao-tendencia', nome: 'Projeção de Tendência', conteudo: 'Projeção de Tendência' },
  { rota: '/modo-apresentacao', nome: 'Modo Apresentação', conteudo: 'Evolução do' },
]

for (const { rota, nome, conteudo } of TELAS) {
  test(`${nome}: abre com dados, sem erro e sem cortar a tela`, async ({ page }) => {
    const erros: string[] = []
    page.on('pageerror', (e) => erros.push(e.message))

    await page.goto(rota)
    await expect(page).toHaveTitle(`${nome} · EcoMonitor`)
    await expect(page.getByRole('heading', { name: conteudo }).first()).toBeVisible()
    await expect(page.locator('main canvas').first()).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)

    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(sobra).toBeLessThanOrEqual(0)
    expect(erros).toEqual([])
  })
}

test('indicadores mostram números, não traços', async ({ page }) => {
  await page.goto('/')
  const taxa = page.locator('.kpi').filter({ hasText: 'Taxa' })
  await expect(taxa).toContainText(/\d.*km²/)
})

test('trocar o estado muda os dados e voltar restaura o Brasil', async ({ page }) => {
  await page.goto('/')
  const valor = page.locator('.kpi__valor > span').first()
  await expect(valor).toContainText(/\d/)
  const brasil = await valor.innerText()

  await page.getByRole('combobox', { name: 'Estado' }).selectOption({ label: 'Pará' })
  await expect(page.locator('.filtros__valor')).toHaveText('Pará')
  await expect(valor).toHaveText(/\d/)
  await expect(valor).not.toHaveText(brasil)

  await page.getByRole('combobox', { name: 'Estado' }).selectOption('')
  await expect(valor).toHaveText(brasil)
})

test('estado sem taxa do PRODES mostra o aviso', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Estado' }).selectOption({ label: 'São Paulo' })
  await expect(page.getByRole('dialog')).toContainText('São Paulo')
})

test('correlação com poucos anos avisa que é cedo para concluir', async ({ page }) => {
  await page.goto('/correlacao-climatica')
  await expect(page.getByRole('note')).toContainText('poucos anos')
})

test('menu do celular abre, navega e fecha', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'no computador o menu fica sempre visível')
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: 'Navegação principal' })
  await expect(menu).toBeHidden()

  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await menu.getByRole('link', { name: 'Projeção de Tendência' }).click()
  await expect(page).toHaveURL(/projecao-tendencia/)
  await expect(menu).toBeHidden()

  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})
