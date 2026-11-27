import { test, expect } from '@playwright/test'

async function spa(page, path) {
  // Esperar el montaje antes de disparar History API desde la prueba.
  await expect(page.locator('.dev-panel')).toBeAttached()
  await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')) }, path)
}
async function login(page, email = 'luna@ejemplo.com', register = false) {
  await spa(page, register ? '/registro' : '/inicio-sesion')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(register ? 'CatalogoMuestra2026' : 'quizplay')
  await page.getByRole('button', { name: register ? 'Registrarme' : 'Iniciar sesión', exact: true }).click()
  await expect(page).toHaveURL('/perfil')
}
const section = (page, title) => page.locator('.catalog-section').filter({ has: page.getByRole('heading', { name: title, exact: true }) })

async function openGuestPage(page, path) {
  await page.goto(path)
  // load puede adelantarse al montaje por los imports dinámicos de desarrollo.
  // La traza de Windows registró root vacío y un snapshot de carga 9 s después.
  await expect(page.locator('#main')).toBeAttached({ timeout: 15000 })
}

test('búsqueda general y navegación atrás/adelante de la ficha', async ({ page }) => {
  // En la primera ejecución de Windows, solo el goto inicial duró casi 30 s.
  test.setTimeout(60000)
  await page.goto('/')
  await page.getByLabel('Buscar cuestionarios públicos').fill('MUSICA POP')
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await page.locator('.catalog-card').click()
  await expect(page).toHaveURL('/cuestionarios/music-3')
  await expect(page.getByRole('heading', { name: 'MÚSICA POP DE LOS 2000' })).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Buscar cuestionarios públicos')).toHaveValue('MUSICA POP')
  await page.goForward()
  await expect(page.getByRole('heading', { name: 'MÚSICA POP DE LOS 2000' })).toBeVisible()
})

for (const [id, name, category, empty] of [['music', 'Music Quiz', 'Rock', 'Jazz'], ['geo', 'Geo Quiz', 'Capitales', 'Islas'], ['trivia', 'Trivia', 'Ciencia', 'Deportes']]) {
  test(`secciones, categorías y búsqueda de ${name}`, async ({ page }) => {
    await page.goto('/')
    await page.locator('.sidebar').getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveTitle(`${name} · QuizPlay`)
    await expect(page.locator('.sidebar').getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(section(page, 'Recientes').locator('.catalog-card')).toHaveCount(4)
    await expect(section(page, 'Populares').locator('.catalog-card').first()).toHaveAttribute('href', `/cuestionarios/${id}-1`)
    await expect(section(page, 'Tendencias').locator('.catalog-card').first()).toHaveAttribute('href', `/cuestionarios/${id}-2`)
    await expect(section(page, 'Selección del Editor').locator('.catalog-card')).toHaveCount(1)
    await page.getByRole('link', { name: category, exact: true }).click()
    await expect(section(page, 'Recientes').locator('.catalog-card')).toHaveCount(2)
    await expect(section(page, 'Selección del Editor')).toContainText('Todavía no hay destacados')
    await page.getByLabel(`Buscar cuestionarios en ${name}`).fill('zzzzz')
    await expect(page.getByText('No encontramos cuestionarios con esa búsqueda.')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel(`Buscar cuestionarios en ${name}`)).toHaveValue('zzzzz')
    await page.getByLabel(`Buscar cuestionarios en ${name}`).fill('')
    await page.getByRole('link', { name: empty, exact: true }).click()
    await expect(page.getByText('Todavía no hay cuestionarios en esta selección.')).toBeVisible()
  })
}

test('invitado: ficha vacía, permisos, compartir manual, reportar y jugar sin actividad', async ({ page }) => {
  // Incluye cuatro cargas completas y varias interacciones de 950 ms.
  test.setTimeout(60000)
  await openGuestPage(page, '/cuestionarios/music-4')
  await expect(page.getByText('Sin descripción.', { exact: true })).toBeVisible()
  await expect(page.getByText('Sin valoraciones', { exact: true })).toBeVisible()
  await expect(page.locator('.quiz-stats')).toContainText('0 valoraciones')
  for (const name of ['Guardar', 'Comentar', 'Valorar', 'Reaccionar 👍']) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Necesitás iniciar sesión')
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Iniciar sesión' })).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await page.getByRole('button', { name: 'Jugar', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('No se creó ninguna partida')
  await page.keyboard.press('Escape')
  await expect(page.locator('.quiz-stats dd').first()).toHaveText('0')
  await page.getByRole('button', { name: 'Compartir', exact: true }).click()
  const link = await page.getByLabel('Enlace directo a esta ficha').inputValue()
  expect(link).toMatch(/\/cuestionarios\/music-4$/)
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('denied')) } }))
  await page.getByRole('button', { name: 'Copiar enlace' }).click()
  await expect(page.getByRole('dialog')).toContainText('copialo manualmente')
  await expect(page.getByText('Enlace copiado.', { exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Reportar', exact: true }).click()
  await page.getByRole('button', { name: 'Enviar reporte' }).click()
  await expect(page.getByRole('alert')).toContainText('Describí el problema')
  await page.getByLabel('Describí el problema').fill('Portada de prueba incorrecta')
  await page.getByRole('button', { name: 'Enviar reporte' }).click()
  await expect(page.getByText(/Reporte simulado report-1 recibido/)).toBeVisible()
  await openGuestPage(page, link)
  await expect(page.getByRole('heading', { name: 'NUEVAS VOCES' })).toBeVisible()
  for (const id of ['inexistente', 'no-disponible']) {
    await openGuestPage(page, `/cuestionarios/${id}`)
    await expect(page.getByRole('alert')).toContainText('no existe o no está disponible')
    await expect(page.getByRole('button', { name: 'Jugar', exact: true })).toHaveCount(0)
  }
})

test('cuenta: guardados en perfil, comentarios, reacciones, valoración y separación', async ({ page }) => {
  // Recorrido con sesión compartida: guardado, comentario, reacción, dos votos
  // y cambio de cuenta. En Windows agotó 30 s aun avanzando entre operaciones.
  test.setTimeout(60000)
  await page.goto('/')
  await login(page)
  await spa(page, '/cuestionarios/music-1')
  await expect(page.getByText('✓ Ya jugaste este cuestionario')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Retirar de guardados' })).toBeVisible()
  await page.getByRole('link', { name: 'Mis guardados', exact: true }).click()
  await expect(page.locator('.saved-quizzes .catalog-card')).toHaveCount(1)
  await page.locator('.saved-quizzes .catalog-card').click()
  await page.getByLabel('Tu comentario').fill('Me gustó este ejemplo')
  await page.getByRole('button', { name: 'Comentar', exact: true }).click()
  await expect(page.locator('.comments')).toContainText('Me gustó este ejemplo')
  await page.getByRole('button', { name: 'Reaccionar 👍' }).click()
  await expect(page.getByRole('button', { name: 'Reaccionar 👍' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Tu valoración').selectOption('1')
  await page.getByRole('button', { name: 'Valorar', exact: true }).click()
  await expect(page.locator('.quiz-stats')).toContainText('3 valoraciones')
  await expect(page.locator('.quiz-stats')).toContainText('3,33 / 5')
  await page.getByLabel('Tu valoración').selectOption('3')
  await page.getByRole('button', { name: 'Valorar', exact: true }).click()
  await expect(page.locator('.quiz-stats')).toContainText('4 / 5')
  await expect(page.locator('.quiz-stats')).toContainText('3 valoraciones')
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await login(page, 'nueva@ejemplo.com', true)
  await spa(page, '/cuestionarios/music-1')
  await expect(page.getByText('Todavía no jugaste este cuestionario')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeVisible()
  await expect(page.getByLabel('Tu valoración')).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Reaccionar 👍' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Jugar', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('No se creó ninguna partida')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Todavía no jugaste este cuestionario')).toBeVisible()
  await expect(page.locator('.quiz-stats dd').first()).toHaveText('20')
  const storage = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) }))
  expect(storage).toEqual({ local: ['quizplay-theme'], session: [] })
})

test('carga real, error/reintento, vacío, error de acción y consultas obsoletas', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/modos/music')
  await page.getByText('Probar la maqueta', { exact: true }).click()
  const state = page.getByLabel('Estado de muestra')
  await state.selectOption('loading')
  await expect(page.getByText('Cargando cuestionarios…', { exact: true })).toBeVisible()
  await state.selectOption('error')
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click()
  await expect(section(page, 'Recientes').locator('.catalog-card')).toHaveCount(4)
  await state.selectOption('catalog-empty')
  await expect(page.getByText('Todavía no hay cuestionarios en esta selección.')).toBeVisible()
  await state.selectOption('normal')
  await page.evaluate(async () => {
    const { catalogService } = await import('/src/services/catalogService.js')
    const original = catalogService.explore
    // API que ignora la cancelación: el componente igualmente descarta la respuesta vieja.
    catalogService.explore = async (params, options) => {
      if (params.categoryId === 'rock') { await new Promise(resolve => setTimeout(resolve, 1800)); return original(params) }
      return original(params, options)
    }
  })
  await page.getByRole('link', { name: 'Rock', exact: true }).click()
  await page.getByRole('link', { name: 'Pop', exact: true }).click()
  await expect(section(page, 'Recientes').locator('.catalog-card')).toHaveCount(2)
  await page.waitForTimeout(2800)
  await expect(section(page, 'Recientes')).not.toContainText('Rock de acá')
  await login(page)
  await spa(page, '/cuestionarios/music-4')
  if (await page.locator('.dev-panel').getAttribute('open') === null) await page.getByText('Probar la maqueta', { exact: true }).click()
  await state.selectOption('action-error')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Procesando acción…', { exact: true })).toBeVisible()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Reintentar acción' }).click()
  await expect(page.getByRole('button', { name: 'Retirar de guardados' })).toBeVisible()
})

for (const [width, height] of [[320, 740], [390, 844], [844, 390], [1440, 900]]) {
  test.describe(() => {
    test.use({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000 })

    test(`F04 temas, teclado y geometría ${width}x${height}`, async ({ page }) => {
      // Cinco cargas directas, ambos temas por ruta y el diálogo consumieron 30 s en Windows.
      test.setTimeout(45000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      for (const path of ['/', '/modos/music', '/modos/geo?categoria=capitales', '/modos/trivia', '/cuestionarios/music-1']) {
        await page.goto(path)
        await expect(page.locator('.catalog-card, .quiz-stats').first()).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        for (const theme of ['oscuro', 'claro']) {
          await page.getByRole('button', { name: `Activar modo ${theme}` }).click()
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
          expect(await page.locator('img').evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0))).toBe(true)
        }
        await expect(page.locator('.dev-panel')).not.toHaveAttribute('open')
      }
      await page.getByRole('button', { name: 'Reportar', exact: true }).click()
      await page.getByLabel('Describí el problema').focus()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Enviar reporte' })).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'Cerrar ×' })).toBeFocused()
      const box = await page.getByRole('dialog').boundingBox()
      expect(box.x).toBeGreaterThanOrEqual(15); expect(box.y).toBeGreaterThanOrEqual(15)
      expect(box.height).toBeLessThanOrEqual(height - 32)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Reportar', exact: true })).toBeFocused()
      expect(errors).toEqual([])
    })
  })
}

test('cancelar una interacción al navegar no guarda ni confirma; recarga limpia la simulación', async ({ page }) => {
  await page.goto('/')
  await login(page, 'otra@ejemplo.com', true)
  await spa(page, '/cuestionarios/trivia-4')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Procesando acción…', { exact: true })).toBeVisible()
  await page.locator('.detail-nav').getByRole('link', { name: 'Trivia', exact: true }).click()
  await page.waitForTimeout(1100)
  await spa(page, '/cuestionarios/trivia-4')
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Retirar de guardados' })).toBeVisible()
  await page.getByRole('button', { name: 'Retirar de guardados' }).click()
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Compartir', exact: true }).click()
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.copiedLink = value } } }))
  await page.getByRole('button', { name: 'Copiar enlace' }).click()
  await expect(page.getByText('Enlace copiado.', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.copiedLink)).toMatch(/\/cuestionarios\/trivia-4$/)
  await page.keyboard.press('Escape')
  await page.reload()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('Necesitás iniciar sesión')
})
