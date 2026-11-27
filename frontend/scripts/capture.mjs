// Capturas F02/F03 + F04. Referencias originales fuera del repo.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const project = fileURLToPath(new URL('../', import.meta.url))
const directory = resolve(process.env.CAPTURE_DIR || fileURLToPath(new URL('../artifacts/f04-visual/', import.meta.url)))
const outputURL = pathToFileURL(directory + sep)
const outputPath = name => fileURLToPath(new URL(name, outputURL))
const appURL = process.env.APP_URL || 'http://127.0.0.1:5175'
// APP_URL conserva el recorrido local contra un servidor de desarrollo existente,
// sin exigir dist ni arrancar/cerrar servidores ajenos. Sin APP_URL se verifica también producción.
const verifyProduction = !process.env.APP_URL
const servers = []
const manifest = [], errors = []
let browser
await mkdir(directory, { recursive: true })

async function startServer(port, preview = false) {
  const server = spawn(process.execPath, [fileURLToPath(new URL('node_modules/vite/bin/vite.js', pathToFileURL(project))), ...(preview ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: project, stdio: ['ignore', 'ignore', 'pipe'] })
  servers.push(server)
  let failure, diagnostics = ''
  server.on('error', error => { failure = error })
  server.stderr.on('data', chunk => { diagnostics = (diagnostics + chunk).slice(-2000) })
  for (let i = 0; i < 100; i++) {
    await delay(100)
    if (failure) throw failure
    if (server.exitCode !== null) throw new Error(`Vite ${port} terminó: ${diagnostics}`)
    try {
      if ((await fetch(`http://127.0.0.1:${port}`, { signal: AbortSignal.timeout(1000) })).ok) {
        // Detectar --strictPort si otro proceso ya atendía ese puerto.
        await delay(150)
        if (server.exitCode !== null) throw new Error(`Vite ${port} terminó: ${diagnostics}`)
        return
      }
    } catch (error) {
      if (server.exitCode !== null) throw error
    }
  }
  throw new Error(`No inició Vite en ${port}. ${diagnostics}`)
}

try {
  if (!process.env.APP_URL) {
    await startServer(5175)
    await startServer(5176, true)
  }
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
  for (const width of [1440, 390, 320, 844]) {
    for (const theme of ['light', 'dark']) {
      const height = width === 844 ? 390 : width === 320 ? 740 : width === 390 ? 844 : 900
      const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000 })
      try {
        await context.addInitScript(theme => localStorage.setItem('quizplay-theme', theme), theme)
        const page = await context.newPage()
        page.on('pageerror', error => errors.push(error.message))
        await page.goto(appURL)
        // Esperar el montaje antes de usar History API; conservar la sesión en memoria.
        await page.locator('.dev-panel').waitFor()
        await page.locator('.home-catalog .catalog-card').first().waitFor()
        async function navigate(route) {
          await page.evaluate(route => {
            history.pushState(null, '', route)
            dispatchEvent(new PopStateEvent('popstate'))
          }, route)
        }
        async function capture(name, requestedHeight = height, fullPage = true) {
          await page.setViewportSize({ width, height: width === 844 ? 390 : requestedHeight })
          await page.evaluate(async () => {
            await Promise.all([document.fonts.load('16px Inter'), document.fonts.load('24px "Press Start 2P"')])
            await document.fonts.ready
            await Promise.all([...document.images].map(img => img.decode().catch(() => {})))
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          })
          const dimensions = await page.evaluate(() => ({
            width: innerWidth, height: innerHeight,
            contentHeight: document.documentElement.scrollHeight,
            scrollWidth: document.documentElement.scrollWidth,
            inter: document.fonts.check('16px Inter'),
            retro: document.fonts.check('24px "Press Start 2P"'),
          }))
          assert.ok(dimensions.scrollWidth <= dimensions.width, `${name}: desbordamiento horizontal`)
          assert.ok(dimensions.inter && dimensions.retro, `${name}: fuentes no disponibles`)
          const file = `${name}-${width}-${theme}.png`
          // URL -> ruta nativa: evita /C:/... y conserva espacios/acentos en Windows.
          await page.screenshot({ path: outputPath(file), fullPage })
          manifest.push({ file, name, theme, fullPage, ...dimensions })
        }
        await capture('inicio', width === 1440 ? 1059 : 620)
        await page.getByRole('button', { name: 'Explorar Music Quiz', exact: true }).filter({ visible: true }).click()
        await page.getByRole('heading', { name: 'MUSIC QUIZ', exact: true }).waitFor()
        await page.locator('.catalog-section .catalog-card').first().waitFor()
        await capture('music')
        for (const [id, heading] of [['geo', 'GEO QUIZ'], ['trivia', 'TRIVIA']]) {
          await navigate(`/modos/${id}`)
          await page.getByRole('heading', { name: heading, exact: true }).waitFor()
          await page.locator('.catalog-section .catalog-card').first().waitFor()
          await capture(id)
        }
        for (const [id, name, heading] of [['music-1', 'ficha', 'ROCK DE ACÁ'], ['music-4', 'ficha-vacia', 'NUEVAS VOCES']]) {
          await navigate(`/cuestionarios/${id}`)
          await page.getByRole('heading', { name: heading, exact: true }).waitFor()
          await capture(name)
        }
        await page.getByRole('button', { name: 'Reportar', exact: true }).click()
        await page.getByRole('dialog').waitFor()
        await capture('reporte', height, false)
        await page.keyboard.press('Escape')
        // Volver al Inicio antes de revisar su lateral: ya no hay diálogo “Próximamente”.
        await navigate('/')
        await page.locator('.home-catalog .catalog-card').first().waitFor()
        if (width >= 768) {
          await page.getByRole('button', { name: 'Plegar menú', exact: true }).click()
          await capture('inicio-plegado', 1059)
          await page.getByRole('button', { name: 'Desplegar menú', exact: true }).click()
        } else {
          await page.getByRole('button', { name: 'Abrir menú' }).click()
          await capture('inicio-menu', 620, false)
          await page.keyboard.press('Escape')
        }
        await navigate('/registro')
        await page.getByRole('button', { name: 'Registrarme', exact: true }).waitFor()
        await capture('registro', width === 1440 ? 900 : 860)
        await navigate('/inicio-sesion')
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).waitFor()
        await capture('ingreso', width === 1440 ? 900 : 844)
        await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
        await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
        await page.waitForURL('**/perfil')
        await page.getByRole('heading', { name: 'luna_quiz' }).waitFor()
        await page.locator('.saved-quizzes').getByText('No guardaste cuestionarios todavía.', { exact: false }).waitFor()
        await capture('perfil', width === 1440 ? 900 : 844)
        if (width < 768) {
          await page.getByRole('button', { name: 'Ayuda: Racha global', exact: true }).click()
          await capture('ayuda', 844, false)
          await page.keyboard.press('Escape')
        }
        await page.getByRole('link', { name: 'Editar perfil', exact: true }).click()
        await page.getByLabel('Nombre de usuario').waitFor()
        await capture('editar', width === 1440 ? 900 : 888)
        await page.locator('.dev-panel summary').click()
        await capture('panel-desarrollo', width === 1440 ? 900 : 844)
      } finally { await context.close() }
    }
  }
  if (verifyProduction) {
    const page = await browser.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('http://127.0.0.1:5176/modos/music')
    await page.locator('.catalog-card').first().waitFor()
    assert.equal(await page.getByText('Probar la maqueta').count(), 0)
    assert.equal(await page.locator('html').getAttribute('lang'), 'es')
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#6d28d9')
    const favicon = await page.locator('link[rel="icon"]').getAttribute('href')
    const icon = await page.request.get(new URL(favicon, page.url()).href)
    assert.ok(icon.ok() && icon.headers()['content-type'].includes('image/png'))
    await page.goto('http://127.0.0.1:5176/cuestionarios/music-4')
    await page.getByRole('button', { name: 'Jugar', exact: true }).click()
    await page.getByRole('dialog').waitFor()
    assert.match(await page.getByRole('dialog').innerText(), /No se creó ninguna partida/)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.getByRole('dialog').getByRole('link', { name: 'Iniciar sesión' }).click()
    await page.getByLabel('Correo electrónico').fill('luna@ejemplo.com')
    await page.getByLabel('Contraseña', { exact: true }).fill('quizplay')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await page.getByRole('alert').waitFor()
    assert.match(await page.getByRole('alert').innerText(), /no son correctos/)
    for (const file of (await readdir(resolve(project, 'dist/assets'))).filter(name => /\.(js|css)$/.test(name))) {
      assert.doesNotMatch(await readFile(resolve(project, 'dist/assets', file), 'utf8'), /Probar la maqueta|luna@ejemplo\.com|catalog-empty|action-error|demo-state|dev-panel|Luna muestra/)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  await writeFile(outputPath('manifest.json'), JSON.stringify(manifest, null, 2))
  await writeFile(outputPath('verification.json'), JSON.stringify({
    captures: manifest.length, appURL,
    production: verifyProduction ? 'Aprobada: panel, permisos, credenciales de muestra, favicon PNG y metadatos.' : 'No ejecutada: APP_URL usa un servidor de desarrollo externo.',
    platform: process.platform, errors,
  }, null, 2))
  console.log(`${manifest.length} capturas F02/F03 + F04 en ${directory}. Producción: ${verifyProduction ? 'verificada' : 'no ejecutada (APP_URL)'}.`)
} finally {
  await browser?.close()
  for (const server of servers) server.kill()
}
