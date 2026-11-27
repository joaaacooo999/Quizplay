import { expect, test } from '@playwright/test'

const warning = page => page.getByRole('dialog', { name: 'Cambios sin guardar' })
const nameField = page => page.getByLabel('Nombre de usuario')
const photoField = page => page.getByLabel('Seleccionar foto de perfil')
const avatar = page => page.locator('.avatar img')
const edit = page => page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
const cancel = page => page.getByRole('link', { name: 'Cancelar', exact: true }).click()
const discard = page => warning(page).getByRole('button', { name: 'Descartar cambios' }).click()
const save = page => page.getByRole('button', { name: 'Guardar cambios' }).click()

async function signIn(page) {
  await page.goto('/inicio-sesion')
  await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'luna_quiz' })).toBeVisible()
}

for (const mobile of [false, true]) {
  for (const dark of [false, true]) {
    test.describe(`${mobile ? 'móvil táctil' : 'escritorio'} ${dark ? 'oscuro' : 'claro'}`, () => {
      test.use({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        isMobile: mobile, hasTouch: mobile,
      })

      test('nombre, foto, aviso del menú y guardado', async ({ page }) => {
        await signIn(page)
        if (dark) await page.getByRole('button', { name: 'Activar modo oscuro' }).click()
        await expect(page.locator('html')).toHaveAttribute('data-theme', dark ? 'dark' : 'light')
        await edit(page)
        await expect(nameField(page)).toHaveValue('luna_quiz')
        await cancel(page)
        await expect(page).toHaveURL('/perfil')
        await expect(warning(page)).toHaveCount(0)

        await edit(page)
        const initialPhoto = await avatar(page).getAttribute('src')
        await photoField(page).setInputFiles('src/assets/logo-quizplay.png')
        await expect(avatar(page)).toHaveAttribute('src', /^data:image\/png/)
        for (const invalid of ['', '   ']) {
          await nameField(page).fill(invalid)
          await expect(avatar(page)).toHaveAttribute('alt', 'Foto de perfil')
          await save(page)
          await expect(nameField(page)).toHaveAccessibleDescription('Ingresá un nombre de usuario.')
          await expect(nameField(page)).toBeFocused()
          await expect(nameField(page)).toHaveValue(invalid)
          await expect(avatar(page)).toHaveAttribute('src', /^data:image\/png/)
          await expect(page).toHaveURL('/editar-perfil')
        }
        await nameField(page).fill(' luna_quiz ')
        if (mobile) await page.getByRole('button', { name: 'Abrir menú' }).click()
        const menu = page.getByRole('navigation', { name: mobile ? 'Navegación móvil' : 'Navegación principal' })
        const destination = menu.getByRole('link', { name: 'Music Quiz', exact: true })
        await destination.click()
        const stay = warning(page).getByRole('button', { name: 'Seguir editando' })
        const discardButton = warning(page).getByRole('button', { name: 'Descartar cambios' })
        await expect(stay).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(discardButton).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(stay).toBeFocused()
        await stay.click()
        await expect(destination).toBeFocused()
        if (mobile) {
          await page.getByRole('dialog', { name: 'Menú' }).getByRole('button', { name: 'Cerrar ×', exact: true }).click()
        }
        await expect(page).toHaveURL('/editar-perfil')
        await expect(nameField(page)).toHaveValue(' luna_quiz ')
        await expect(avatar(page)).toHaveAttribute('src', /^data:image\/png/)

        await photoField(page).setInputFiles('src/assets/foto-perfil-muestra.jpg')
        await expect(avatar(page)).toHaveAttribute('src', initialPhoto)
        await cancel(page)
        await expect(page).toHaveURL('/perfil')
        await expect(warning(page)).toHaveCount(0)
        await edit(page)
        await nameField(page).fill('  Luna corregida  ')
        await expect(avatar(page)).toHaveAttribute('alt', 'Foto de Luna corregida')
        await save(page)
        await expect(page.getByText('Cambios guardados', { exact: true })).toBeVisible()
        await expect(page.getByRole('heading', { name: 'Luna corregida', exact: true })).toBeVisible()
        await expect(avatar(page)).toHaveAttribute('alt', 'Foto de Luna corregida')
        await expect(warning(page)).toHaveCount(0)
        await edit(page)
        await expect(nameField(page)).toHaveValue('Luna corregida')
        await expect(avatar(page)).toHaveAttribute('alt', 'Foto de Luna corregida')
      })

      test('registro informa las reglas, conserva el texto pegado y mantiene las credenciales exactas', async ({ page, context }) => {
        await page.goto('/registro')
        if (dark) await page.getByRole('button', { name: 'Activar modo oscuro' }).click()
        const email = page.getByLabel('Correo electrónico')
        const password = page.getByLabel('Contraseña', { exact: true })
        const submit = page.getByRole('button', { name: 'Registrarme', exact: true })
        await expect(password).toHaveAccessibleDescription(/entre 15 y 64 caracteres.*mayúscula.*minúscula.*número.*símbolos y espacios/)
        await expect(password).toHaveAttribute('autocomplete', 'new-password')
        await email.fill('correccion@ejemplo.com')
        await password.fill('Ab1' + 'x'.repeat(11))
        await submit.click()
        await expect(password).toHaveAccessibleDescription(/La contraseña debe tener al menos 15 caracteres/)
        await expect(password).toBeFocused()
        await password.fill('Ab1' + 'x'.repeat(62))
        await submit.click()
        await expect(password).toHaveAccessibleDescription(/La contraseña no puede superar los 64 caracteres/)
        await expect(password).toHaveValue('Ab1' + 'x'.repeat(62))
        if (!mobile && !dark) {
          for (const [value, message] of [
            ['ab1' + 'x'.repeat(12), 'Falta al menos una mayúscula.'],
            ['AB1' + 'X'.repeat(12), 'Falta al menos una minúscula.'],
            ['Abc' + 'x'.repeat(12), 'Falta al menos un número.'],
          ]) {
            await password.fill(value)
            await submit.click()
            await expect(page.getByText(message, { exact: true })).toBeVisible()
          }
        }
        const exact = dark ? ' Ab1!' + 'x'.repeat(58) + ' ' : ' Ab1!' + 'x'.repeat(9) + ' '
        await context.grantPermissions(['clipboard-read', 'clipboard-write'])
        await page.evaluate(text => navigator.clipboard.writeText(text), exact)
        await password.fill('')
        await password.press('Control+v')
        await expect(password).toHaveValue(exact)
        await submit.click()
        await expect(page.getByText('Cuenta creada', { exact: true })).toBeVisible()
        if (mobile) await page.getByRole('button', { name: 'Abrir menú' }).click()
        await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
        await page.goBack()
        await page.goBack()
        await expect(page).toHaveURL('/registro')
        await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).click()
        await expect(password).toHaveAttribute('autocomplete', 'current-password')
        await email.fill('correccion@ejemplo.com')
        await password.fill(exact)
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
        await expect(page.getByText('Ingreso confirmado', { exact: true })).toBeVisible()
      })
    })
  }
}

test('Adelante restaura el borrador al quedarse y retoma la entrada al descartar', async ({ page }) => {
  await signIn(page)
  await edit(page)
  await expect(nameField(page)).toHaveValue('luna_quiz')
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await expect(page).toHaveURL('/')
  await page.goBack()
  await nameField(page).fill('Nombre pendiente')
  await page.goForward()
  await expect(warning(page)).toBeVisible()
  await expect(page).toHaveURL('/editar-perfil')
  await page.keyboard.press('Escape')
  await expect(nameField(page)).toHaveValue('Nombre pendiente')
  await page.goForward()
  await discard(page)
  await expect(page).toHaveURL('/')
  await expect(page.locator('main')).toBeFocused()
  await page.goBack()
  await expect(nameField(page)).toHaveValue('luna_quiz')
})

test('descartar desde el menú móvil cierra ambos diálogos y navega al destino solicitado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)
  await edit(page)
  await nameField(page).fill('Nombre descartado')
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  await page.getByRole('navigation', { name: 'Navegación móvil' }).getByRole('link', { name: 'Geo Quiz' }).click()
  await discard(page)
  await expect(page).toHaveURL('/modos/geo')
  await expect(page.locator('main')).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  await page.goBack()
  await expect(nameField(page)).toHaveValue('luna_quiz')
})

test('recargar con cambios usa el aviso nativo y permite conservar la edición', async ({ page }) => {
  await signIn(page)
  await edit(page)
  await nameField(page).click()
  await nameField(page).fill('Nombre pendiente')
  const handleDialog = page.waitForEvent('dialog').then(async dialog => {
    expect(dialog.type()).toBe('beforeunload')
    await dialog.dismiss()
  })
  await page.evaluate(() => location.reload())
  await handleDialog
  await expect(nameField(page)).toHaveValue('Nombre pendiente')
  await expect(warning(page)).toHaveCount(0)
  await nameField(page).fill(' luna_quiz ')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Invitado · sin perfil persistente' })).toBeVisible()
})

async function picture(page, width, height, type) {
  const base64 = await page.evaluate(({ width, height, type }) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas.toDataURL(type).split(',')[1]
  }, { width, height, type })
  return Buffer.from(base64, 'base64')
}

test('foto verifica bytes, formato, dimensiones, lectura y decodificación en orden', async ({ page }) => {
  await signIn(page)
  await edit(page)
  await nameField(page).fill('Nombre pendiente')
  await expect(page.getByText('JPEG o PNG, hasta 5 MiB y 4096 px por lado.', { exact: true })).toBeVisible()
  await expect(photoField(page)).toHaveAttribute('accept', 'image/jpeg,image/png')
  const jpeg = await picture(page, 2, 1, 'image/jpeg')
  const png = await picture(page, 4096, 1, 'image/png')
  const limit = Buffer.alloc(5 * 1024 * 1024)
  png.copy(limit)
  await photoField(page).setInputFiles({ name: 'limite.png', mimeType: 'image/png', buffer: limit })
  await expect(avatar(page)).toHaveAttribute('src', /^data:image\/png/)
  expect(await avatar(page).evaluate(image => image.src.length)).toBeGreaterThan(limit.length)
  await photoField(page).setInputFiles({ name: 'valida.jpg', mimeType: 'image/jpeg', buffer: jpeg })
  const lastValid = `data:image/jpeg;base64,${jpeg.toString('base64')}`
  await expect(avatar(page)).toHaveAttribute('src', lastValid)
  await page.evaluate(() => {
    const read = FileReader.prototype.readAsArrayBuffer
    const decode = Image.prototype.decode
    window.photoCalls = { read: 0, decode: 0 }
    FileReader.prototype.readAsArrayBuffer = function (...args) {
      window.photoCalls.read++
      return read.apply(this, args)
    }
    Image.prototype.decode = function (...args) {
      window.photoCalls.decode++
      return decode.apply(this, args)
    }
  })
  const alert = page.getByRole('alert')
  await photoField(page).setInputFiles({
    name: 'peso.png', mimeType: 'image/png', buffer: Buffer.concat([limit, Buffer.from([0])]),
  })
  await expect(alert).toContainText('supera el máximo de 5 MiB')
  expect(await page.evaluate(() => window.photoCalls)).toEqual({ read: 0, decode: 0 })
  await photoField(page).setInputFiles({
    name: 'disfrazada.png', mimeType: 'image/png', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),
  })
  await expect(alert).toContainText('como JPEG o PNG')
  for (const [width, height, type, name] of [
    [4097, 1, 'image/png', 'ancha.png'], [1, 4097, 'image/jpeg', 'alta.jpg'],
  ]) {
    await photoField(page).setInputFiles({ name, mimeType: type, buffer: await picture(page, width, height, type) })
    await expect(alert).toContainText('supera el máximo de 4096 px por lado')
    expect(await page.evaluate(() => window.photoCalls.decode)).toBe(0)
  }
  await photoField(page).setInputFiles({ name: 'rota.png', mimeType: 'image/png', buffer: png.subarray(0, 33) })
  await expect(alert).toContainText('No pudimos abrir esa imagen.')
  expect(await page.evaluate(() => window.photoCalls.decode)).toBe(1)
  await page.evaluate(() => {
    FileReader.prototype.readAsArrayBuffer = function () {
      queueMicrotask(() => {
        this.dispatchEvent(new Event('error'))
        this.dispatchEvent(new Event('loadend'))
      })
    }
  })
  await photoField(page).setInputFiles({ name: 'lectura.jpg', mimeType: 'image/jpeg', buffer: jpeg })
  await expect(alert).toContainText('No pudimos leer el archivo')
  await expect(avatar(page)).toHaveAttribute('src', lastValid)
  await expect(nameField(page)).toHaveValue('Nombre pendiente')
})

test('salir durante la decodificación conserva la foto guardada', async ({ page }) => {
  await signIn(page)
  const original = await avatar(page).getAttribute('src')
  await edit(page)
  await page.evaluate(() => {
    const decode = Image.prototype.decode
    Image.prototype.decode = function () {
      const { promise, resolve } = Promise.withResolvers()
      const result = promise.then(() => decode.call(this)).catch(error => error.name)
      window.pendingPhoto = { image: this, resolve, result }
      return result
    }
  })
  await photoField(page).setInputFiles('src/assets/logo-quizplay.png')
  await page.waitForFunction(() => !!window.pendingPhoto)
  await cancel(page)
  await expect(page).toHaveURL('/perfil')
  await expect(warning(page)).toHaveCount(0)
  const released = await page.evaluate(async () => {
    const { image, resolve, result } = window.pendingPhoto
    const cancelled = !image.hasAttribute('src')
    resolve()
    await result
    return cancelled
  })
  expect(released).toBe(true)
  await expect(avatar(page)).toHaveAttribute('src', original)
  await edit(page)
  await expect(avatar(page)).toHaveAttribute('src', original)
})
