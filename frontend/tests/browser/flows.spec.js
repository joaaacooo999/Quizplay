import { test, expect } from '@playwright/test'

const registrationPassword = 'CuentaNueva2026'

async function signIn(page) {
  await page.goto('/inicio-sesion')
  await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
}
async function slowService(page) {
  await page.route('**/src/services/index.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `import {createMockAccountService} from '/src/services/mockAccountService.js'; import {seedAccounts} from '/src/development/scenarios.js'; export const development=null; export const accountService=createMockAccountService({delay:1000,seedAccounts});`,
    }),
  )
}

async function holdNextAccountOperation(page, method) {
  await page.evaluate(async (method) => {
    const { accountService } = await import('/src/services/index.js')
    const original = accountService[method]
    const { promise, resolve } = Promise.withResolvers()
    const operation = { release: resolve }
    window.heldAccountOperation = operation
    accountService[method] = (data, options) => {
      accountService[method] = original
      operation.signal = options.signal
      operation.result = promise.then(() => original(data, options))
      return operation.result
    }
  }, method)
}

async function releaseAbortedAccountOperation(page) {
  // La navegación debe abortar la señal de la operación antes de que el servicio continúe.
  await page.waitForFunction(() => window.heldAccountOperation.signal?.aborted)
  const result = await page.evaluate(() => {
    const { release, result } = window.heldAccountOperation
    release()
    return result.then(() => null, (error) => error.name)
  })
  expect(result).toBe('AbortError')
}

test('registro: campos, correo inválido, duplicado, carga, éxito y perfil propio vacío', async ({
  page,
}) => {
  await slowService(page)
  await page.goto('/registro')
  const submit = page.getByRole('button', { name: 'Registrarme', exact: true })
  await submit.click()
  await expect(
    page.getByText('Ingresá tu correo electrónico.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('Correo electrónico')).toBeFocused()
  await expect(
    page.getByText('Ingresá tu contraseña.', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('no-es-correo')
  await submit.click()
  await expect(
    page.getByText('Ingresá un correo electrónico válido.'),
  ).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill(registrationPassword)
  await submit.click()
  await expect(
    page.getByText('Registro en curso', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Registrando…' }),
  ).toBeDisabled()
  await expect(page.getByText('Este correo ya está registrado.')).toBeVisible()
  await page.getByLabel('Correo electrónico').fill('nueva@ejemplo.com')
  await submit.click()
  await expect(page.getByText('Cuenta creada', { exact: true })).toBeVisible()
  await expect(page).toHaveURL('/perfil')
  await expect(
    page.getByText('Carga del perfil', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'nueva', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Todavía no hay partidas', { exact: false }),
  ).toBeVisible()
  await expect(page.getByText('luna_quiz')).toHaveCount(0)
  const storage = await page.evaluate(() => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
    url: location.href,
  }))
  expect(JSON.stringify(storage)).not.toContain('nueva@')
  expect(storage.session).toEqual({})
  expect(Object.keys(storage.local)).toEqual(['quizplay-theme'])
})

test('ingreso fallido, cierre de sesión y acceso directo como invitado', async ({
  page,
}) => {
  // Las cuatro cargas directas dejaron la última comprobación de invitado después de los 30 s.
  test.setTimeout(45000)
  await page.goto('/perfil')
  await expect(
    page.getByRole('heading', { name: 'Invitado · sin perfil persistente' }),
  ).toBeVisible()
  await page.goto('/editar-perfil')
  await expect(
    page.getByRole('heading', { name: 'Invitado · sin perfil persistente' }),
  ).toBeVisible()
  await page.goto('/inicio-sesion')
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(page.locator('input[aria-invalid=true]')).toHaveCount(2)
  await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta')
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(page.getByRole('alert')).toContainText(
    'El correo o la contraseña no son correctos',
  )
  await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(
    page.getByText('Ingreso confirmado', { exact: true }),
  ).toBeVisible()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page).toHaveURL('/')
  await page.goto('/perfil')
  await expect(
    page.getByRole('heading', { name: 'Invitado · sin perfil persistente' }),
  ).toBeVisible()
})

test('edición: foto ilegible, vista previa, cancelación y guardado confirmado', async ({
  page,
}) => {
  await slowService(page)
  await signIn(page)
  const original = await page.locator('.avatar img').getAttribute('src')
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await page.getByLabel('Nombre de usuario').fill('No guardar')
  await page
    .getByLabel('Seleccionar foto de perfil')
    .setInputFiles({
      name: 'rota.png',
      mimeType: 'image/png',
      buffer: Buffer.from('no es una imagen'),
    })
  await expect(page.getByRole('alert')).toContainText(
    'No pudimos abrir esa imagen',
  )
  await page
    .getByLabel('Seleccionar foto de perfil')
    .setInputFiles('src/assets/logo-quizplay.png')
  await expect(page.locator('.avatar img')).toHaveAttribute(
    'src',
    /^data:image\/png/,
  )
  await page.getByRole('link', { name: 'Cancelar', exact: true }).click()
  await page.getByRole('button', { name: 'Descartar cambios' }).click()
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
  await expect(page.locator('.avatar img')).toHaveAttribute('src', original)
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await page.getByLabel('Nombre de usuario').fill('Luna renovada')
  await page
    .getByLabel('Seleccionar foto de perfil')
    .setInputFiles('src/assets/logo-quizplay.png')
  await expect(page.locator('.avatar img')).toHaveAttribute(
    'src',
    /^data:image\/png/,
  )
  // Retener esta operación hasta comprobar el estado pendiente. Un delay de
  // 1 s puede terminar entre dos aserciones en un equipo bajo carga.
  await page.evaluate(async () => {
    const { accountService } = await import('/src/services/index.js')
    const original = accountService.updateProfile
    accountService.updateProfile = async (...args) => {
      await new Promise(resolve => { window.releaseProfileSave = resolve })
      return original(...args)
    }
  })
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByText('Guardado de perfil', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardando…' })).toBeDisabled()
  await page.evaluate(() => window.releaseProfileSave())
  await expect(
    page.getByText('Cambios guardados', { exact: true }),
  ).toBeVisible()
  await expect(page).toHaveURL('/perfil')
  await expect(
    page.getByRole('heading', { name: 'Luna renovada' }),
  ).toBeVisible()
  await expect(page.locator('.avatar img')).toHaveAttribute(
    'src',
    /^data:image\/png/,
  )
})

test('salir durante registro/ingreso/guardado no aplica respuestas obsoletas', async ({
  page,
}) => {
  await page.goto('/registro')
  await holdNextAccountOperation(page, 'register')
  await page.getByLabel('Correo electrónico').fill('cancelada@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill(registrationPassword)
  await page.getByRole('button', { name: 'Registrarme', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Registrando…' })).toBeDisabled()
  await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).click()
  await releaseAbortedAccountOperation(page)
  await page.getByLabel('Correo electrónico').fill('cancelada@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill(registrationPassword)
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(page.getByRole('alert')).toBeVisible()
  await holdNextAccountOperation(page, 'signIn')
  await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
  await page
    .getByRole('button', { name: 'Iniciar sesión', exact: true })
    .click()
  await expect(page.getByRole('button', { name: 'Ingresando…' })).toBeDisabled()
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await releaseAbortedAccountOperation(page)
  await expect(
    page
      .getByRole('link', { name: 'Acceder a mi cuenta', exact: true })
      .first(),
  ).toBeVisible()
  await signIn(page)
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await holdNextAccountOperation(page, 'updateProfile')
  await page.getByLabel('Nombre de usuario').fill('No debe guardarse')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('button', { name: 'Guardando…' })).toBeDisabled()
  await page.getByRole('link', { name: 'Cancelar', exact: true }).click()
  await releaseAbortedAccountOperation(page)
  await page.getByRole('button', { name: 'Descartar cambios' }).click()
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
})

test('búsqueda local, modos públicos, teclado y menú móvil con fondo inactivo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 620 })
  await page.goto('/')
  await page.getByLabel('Buscar cuestionarios públicos').fill('MUSICA')
  await expect(page.locator('.sample-card')).toHaveCount(1)
  await page
    .getByLabel('Buscar cuestionarios públicos')
    .fill('sin coincidencias')
  await expect(
    page.getByText('No encontramos cuestionarios con esa búsqueda.'),
  ).toBeVisible()
  await page.getByLabel('Buscar cuestionarios públicos').fill('')
  await page
    .getByRole('button', { name: 'Explorar Music Quiz', exact: true })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL('/modos/music')
  await expect(page.getByRole('heading', { name: 'MUSIC QUIZ', exact: true })).toBeVisible()
  const menu = page.getByRole('button', { name: 'Abrir menú' })
  await menu.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(() => !!document.activeElement.closest('dialog')),
    ).toBe(true)
  }
  await page.keyboard.press('Shift+Tab')
  expect(
    await page.evaluate(() => !!document.activeElement.closest('dialog')),
  ).toBe(true)
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.keyboard.press('Enter')
  await page.mouse.click(360, 400)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await menu.click()
  await page.getByRole('button', { name: 'Cerrar ×' }).click()
  await expect(menu).toBeFocused()
})

test('perfil móvil: carruseles, ayudas completas y secciones compactas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)
  await page.getByRole('button', { name: 'Rachas: tarjeta siguiente' }).click()
  await expect
    .poll(() => page.locator('.streaks').evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Rachas: tarjeta anterior' }).click()
  const help = page.getByRole('button', {
    name: 'Ayuda: Racha global',
    exact: true,
  })
  await help.click()
  const bounds = await page.getByRole('dialog').boundingBox()
  expect(bounds).toMatchObject({ x: 0, y: 0, width: 390, height: 844 })
  await page.keyboard.press('Escape')
  await expect(help).toBeFocused()
  await page
    .locator('.mobile-results summary')
    .filter({ hasText: 'Trivia' })
    .click()
  await expect(
    page
      .locator('.mobile-results')
      .getByText('Ciencia · autocompletado · 10 preguntas'),
  ).toBeVisible()
  await page.getByText('Creaciones · 2', { exact: true }).click()
  await expect(
    page.locator('.collections li').filter({ hasText: 'Rock de acá' }),
  ).toBeVisible()
  await page.getByText('Actividad histórica', { exact: true }).click()
  await page.getByText('Ver partidas de ejemplo', { exact: true }).click()
  await expect(
    page.getByText('08/10/2026 · Cultura general', { exact: true }),
  ).toBeVisible()
})

for (const [width, height] of [[320, 740], [390, 844], [844, 390], [760, 900], [768, 900], [1440, 900]]) {
  test(`cinco páginas: temas, fuentes y panel cerrado a ${width}x${height}`, async ({ page }) => {
    // A 320 px, el formulario llegó después de los 30 s y aún faltaba comprobar la recarga.
    if (width === 320) test.setTimeout(60000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await signIn(page)
    await page.setViewportSize({ width, height })
    // Usar navegación SPA para conservar la sesión simulada en memoria.
    for (const route of [
      '/',
      '/registro',
      '/inicio-sesion',
      '/perfil',
      '/editar-perfil',
    ]) {
      await page.evaluate((route) => {
        history.pushState(null, '', route)
        dispatchEvent(new PopStateEvent('popstate'))
      }, route)
      if (route === '/perfil')
        await expect(
          page.getByRole('heading', { name: 'luna_quiz' }),
        ).toBeVisible()
      if (route === '/editar-perfil')
        await expect(page.getByLabel('Nombre de usuario')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(
          () =>
            document.fonts.check('16px Inter') &&
            document.fonts.check('24px "Press Start 2P"'),
        ),
      ).toBe(true)
      for (const theme of ['oscuro', 'claro']) {
        await page
          .getByRole('button', { name: `Activar modo ${theme}` })
          .click()
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
      }
      await expect(page.locator('.dev-panel')).not.toHaveAttribute('open')
      await expect(page.getByRole('button', { name: 'Restablecer muestra' })).toBeHidden()
    }
    await page.getByRole('button', { name: 'Activar modo oscuro' }).click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(errors).toEqual([])
  })
}

test('formulario por teclado y navegación atrás/adelante', async ({ page }) => {
  await page.goto('/inicio-sesion')
  await page.getByLabel('Correo electrónico').focus()
  await page.keyboard.type('luna@ejemplo.com')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeFocused()
  await page.keyboard.type('quizplay')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Ingreso confirmado', { exact: true })).toBeVisible()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await page.getByLabel('Nombre de usuario').fill('Borrador sin guardar')
  await page.goBack()
  const confirmation = page.getByRole('dialog', { name: 'Cambios sin guardar' })
  await expect(confirmation.getByRole('button', { name: 'Seguir editando' })).toBeFocused()
  await confirmation.getByRole('button', { name: 'Seguir editando' }).click()
  await expect(page).toHaveURL('/editar-perfil')
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue('Borrador sin guardar')
  await page.goBack()
  await confirmation.getByRole('button', { name: 'Descartar cambios' }).click()
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
  await page.goForward()
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue('luna_quiz')
})

for (const width of [320, 390]) {
  test(`gestos táctiles en ambos carruseles a ${width}px`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true })
    const page = await context.newPage()
    await signIn(page)
    const client = await context.newCDPSession(page)
    for (const selector of ['.streaks', '.activity-cards']) {
      const carousel = page.locator(selector)
      await carousel.scrollIntoViewIfNeeded()
      const bounds = await carousel.boundingBox()
      const y = Math.max(60, bounds.y + 110)
      async function swipe(start, end) {
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] })
        for (let i = 1; i <= 8; i++) {
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start + (end - start) * i / 8, y }] })
          await page.waitForTimeout(35)
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await swipe(width - 50, 50)
      await expect.poll(() => carousel.evaluate(el => el.scrollLeft)).toBeGreaterThan(100)
      await page.waitForTimeout(400)
      const after = await carousel.evaluate(el => el.scrollLeft)
      await swipe(50, width - 50)
      await expect.poll(() => carousel.evaluate(el => el.scrollLeft)).toBeLessThan(after - 100)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await context.close()
  })
}

test('guardar sin cambios no llama al servicio; Mi perfil navega desde el menú', async ({ page }) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await page.getByRole('link', { name: 'Mi perfil', exact: true }).click()
  await expect(page).toHaveURL('/perfil')
  await page.evaluate(async () => {
    const { accountService } = await import('/src/services/index.js')
    accountService.updateProfile = async () => { throw new Error('No debe invocarse sin cambios') }
  })
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await page.getByLabel('Nombre de usuario').fill('  luna_quiz  ')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByText('No realizaste cambios', { exact: true })).toBeVisible()
  await expect(page.getByText('Cambios guardados', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
})

test('un fallo de guardado conserva el borrador y permite reintentar', async ({ page }) => {
  await signIn(page)
  await page.evaluate(async () => {
    const { accountService } = await import('/src/services/index.js')
    const original = accountService.updateProfile
    accountService.updateProfile = async (...args) => {
      accountService.updateProfile = original
      throw new Error(`No se pudo guardar ${args[0].name}`)
    }
  })
  await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
  await page.getByLabel('Nombre de usuario').fill('Luna reintento')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('alert')).toContainText('No se pudo guardar Luna reintento')
  await expect(page).toHaveURL('/editar-perfil')
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue('Luna reintento')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('heading', { name: 'Luna reintento' })).toBeVisible()
})

for (const width of [320, 390, 1440]) {
  test(`panel real de pantallas y estados a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const panel = page.locator('.dev-panel')
    await expect(panel).not.toHaveAttribute('open')
    await panel.locator('summary').click()
    const screen = page.getByLabel('Pantalla', { exact: true })
    const state = page.getByLabel('Estado de muestra')
    await screen.selectOption('/perfil')
    await expect(page.getByRole('heading', { name: 'Invitado · sin perfil persistente' })).toBeVisible()
    await expect(state).toBeDisabled()
    for (const route of ['/registro', '/inicio-sesion']) {
      await screen.selectOption(route)
      await expect(page).toHaveURL(route)
      await state.selectOption('empty')
      await expect(page.locator('input[aria-invalid=true]')).toHaveCount(2)
      await state.selectOption(route === '/registro' ? 'existing' : 'invalid')
      await expect(page.getByText(route === '/registro' ? 'Este correo ya está registrado.' : /El correo o la contraseña no son correctos/)).toBeVisible()
      await state.selectOption('loading')
      await expect(page.getByRole('button', { name: route === '/registro' ? 'Registrando…' : 'Ingresando…' })).toBeDisabled()
      await page.waitForTimeout(500)
      await expect(page).toHaveURL(route)
      await state.selectOption('normal')
      await expect(page.getByLabel('Correo electrónico')).toBeEnabled()
      await state.selectOption('success')
      await expect(page).toHaveURL('/perfil')
      await expect(page.getByText(route === '/registro' ? 'Cuenta creada' : 'Ingreso confirmado', { exact: true })).toBeVisible()
    }
    await state.selectOption('loading')
    await expect(page.getByText('Carga del perfil', { exact: true })).toBeVisible()
    await state.selectOption('normal')
    await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
    await screen.selectOption('/editar-perfil')
    await expect(page.getByLabel('Nombre de usuario')).toHaveValue('luna_quiz')
    await state.selectOption('loading')
    await expect(page.getByRole('button', { name: 'Guardando…' })).toBeDisabled()
    await state.selectOption('normal')
    await expect(page.getByLabel('Nombre de usuario')).toHaveValue('luna_quiz')
    await state.selectOption('error')
    await expect(page.getByRole('alert')).toContainText('No se pudo guardar el perfil')
    await expect(page).toHaveURL('/editar-perfil')
    await state.selectOption('success')
    await expect(page).toHaveURL('/perfil')
    await expect(page.getByText('Cambios guardados', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Luna muestra/ })).toBeVisible()
    await page.getByRole('button', { name: 'Restablecer muestra' }).click()
    await expect(page).toHaveURL('/')
    await page.getByRole('button', { name: 'Ver perfil de prueba' }).click()
    await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
    if (width < 768) {
      await page.getByRole('button', { name: 'Abrir menú' }).click()
      await page.getByRole('link', { name: 'Inicio', exact: true }).filter({ visible: true }).click()
      await page.getByRole('button', { name: 'Abrir menú' }).click()
      await page.getByRole('dialog', { name: 'Menú' }).getByRole('link', { name: 'Mi perfil', exact: true }).click()
      await expect(page).toHaveURL('/perfil')
    }
    await page.getByRole('button', { name: 'Volver a invitado' }).click()
    await screen.selectOption('/perfil')
    await expect(page.getByRole('heading', { name: 'Invitado · sin perfil persistente' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

for (const [width, height] of [[320, 740], [390, 844], [844, 390], [1440, 900]]) {
  test(`diálogos compactos y edición en ambos temas a ${width}x${height}`, async ({ page }) => {
    // A 390 px, el arranque y el primer tema consumieron el plazo del recorrido de dos temas.
    if (width === 390) test.setTimeout(60000)
    await signIn(page)
    await page.setViewportSize({ width, height })
    for (const theme of ['oscuro', 'claro']) {
      await page.getByRole('button', { name: `Activar modo ${theme}` }).click()
      await page.evaluate(() => { history.pushState(null, '', '/'); dispatchEvent(new PopStateEvent('popstate')) })
      await page.getByRole('button', { name: 'Explorar Music Quiz', exact: true }).filter({ visible: true }).click()
      await page.locator('#section-popular + p + .catalog-grid a').first().click()
      await page.getByRole('button', { name: 'Jugar', exact: true }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      const box = await page.getByRole('dialog').boundingBox()
      expect(box.height).toBeLessThan(height - 30)
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2)
      expect(Math.abs(box.y + box.height / 2 - height / 2)).toBeLessThan(2)
      expect(box.height).toBeLessThanOrEqual(height - 32)
      await page.keyboard.press('Escape')
      await page.evaluate(() => { history.pushState(null, '', '/editar-perfil'); dispatchEvent(new PopStateEvent('popstate')) })
      const input = page.getByLabel('Nombre de usuario')
      await expect(input).toBeVisible()
      const field = await input.boundingBox()
      const save = await page.getByRole('button', { name: 'Guardar cambios' }).boundingBox()
      const cancel = await page.getByRole('link', { name: 'Cancelar', exact: true }).boundingBox()
      expect(field.height).toBeGreaterThanOrEqual(44)
      expect(save.height).toBeGreaterThanOrEqual(44)
      expect(save.y).toBeGreaterThanOrEqual(field.y + field.height)
      expect(cancel.x >= save.x + save.width || cancel.y >= save.y + save.height).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  })
}

test('contenido centrado y logo exclusivo según lateral en claro y oscuro', async ({ page }, testInfo) => {
  await page.goto('/')
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Activar modo oscuro' }).click()
    for (const collapsed of [false, true]) {
      if (collapsed) await page.getByRole('button', { name: 'Plegar menú', exact: true }).click()
      const sidebar = await page.locator('.sidebar').boundingBox()
      const main = await page.locator('main').boundingBox()
      expect(Math.abs(main.x + main.width / 2 - (sidebar.width + (1440 - sidebar.width) / 2))).toBeLessThan(2)
      const logo = page.locator('.brand img')
      await expect(logo).toHaveCount(1)
      await expect(logo).toHaveAttribute('src', collapsed ? /Q-logo-original\.png/ : /logo-quizplay\.png/)
      await expect.poll(() => logo.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true)
      const geometry = await logo.evaluate(el => {
        const box = el.getBoundingClientRect(), style = getComputedStyle(el)
        return { width: box.width, height: box.height, ratio: el.naturalWidth / el.naturalHeight,
          filter: style.filter, clip: style.clipPath, transform: style.transform }
      })
      expect(geometry.width / geometry.height).toBeCloseTo(geometry.ratio, 2)
      expect(geometry.filter).toBe('none')
      expect(geometry.clip).toBe('none')
      expect(geometry.transform).toBe('none')
      if (collapsed) expect(geometry.width).toBe(48)
      await page.screenshot({ path: testInfo.outputPath(`lateral-${collapsed ? 'cerrado' : 'abierto'}-${theme}.png`) })
    }
    await page.getByRole('button', { name: 'Desplegar menú', exact: true }).click()
  }
})
