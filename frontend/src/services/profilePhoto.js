const maxMiB = 5
const maxBytes = maxMiB * 1024 * 1024
const maxSide = 4096
const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10]
const jpegFrameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])
const invalidImage = 'No pudimos abrir esa imagen. Elegí otra foto e intentá de nuevo.'

export const profilePhotoRequirements = `JPEG o PNG, hasta ${maxMiB} MiB y ${maxSide} px por lado.`
export const profilePhotoAccept = 'image/jpeg,image/png'

function readFile(file, signal, method) {
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const abort = () => reader.abort()
    signal.addEventListener('abort', abort, { once: true })
    reader.onloadend = () => signal.removeEventListener('abort', abort)
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('No pudimos leer el archivo. Intentá con otra foto.'))
    reader.onabort = () => reject(signal.reason)
    try {
      reader[method](file)
    } catch {
      signal.removeEventListener('abort', abort)
      reject(new Error('No pudimos leer el archivo. Intentá con otra foto.'))
    }
  })
}

function jpegDimensions(bytes, view) {
  let offset = 2
  while (offset < bytes.length && bytes[offset] === 0xff) {
    while (bytes[offset] === 0xff) offset++
    const marker = bytes[offset++]
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) break
    if (marker === 0x01) continue
    const length = view.getUint16(offset)
    if (length < 2 || offset + length > bytes.length) break
    if (jpegFrameMarkers.has(marker) && length >= 8) {
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) }
    }
    offset += length
  }
  throw new Error(invalidImage)
}

function inspectPhoto(buffer) {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  if (pngSignature.every((byte, index) => bytes[index] === byte)) {
    // IHDR es el primer bloque y declara las dimensiones antes de los datos de imagen.
    if (bytes.length < 33 || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452)
      throw new Error(invalidImage)
    return { type: 'image/png', width: view.getUint32(16), height: view.getUint32(20) }
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8)
    return { type: 'image/jpeg', ...jpegDimensions(bytes, view) }
  throw new Error('No pudimos abrir esa imagen como JPEG o PNG. Elegí otra foto.')
}

export async function readProfilePhoto(file, signal) {
  if (file.size > maxBytes) throw new Error(`La foto supera el máximo de ${maxMiB} MiB.`)
  const buffer = await readFile(file, signal, 'readAsArrayBuffer')
  signal.throwIfAborted()
  const { type, width, height } = inspectPhoto(buffer)
  if (width > maxSide || height > maxSide)
    throw new Error(`La foto supera el máximo de ${maxSide} px por lado.`)
  if (!width || !height) throw new Error(invalidImage)

  const photo = new Blob([buffer], { type })
  const url = URL.createObjectURL(photo)
  const image = new Image()
  const abort = () => image.removeAttribute('src')
  signal.addEventListener('abort', abort, { once: true })
  try {
    image.src = url
    await image.decode()
  } catch {
    signal.throwIfAborted()
    throw new Error(invalidImage)
  } finally {
    signal.removeEventListener('abort', abort)
    URL.revokeObjectURL(url)
  }
  return readFile(photo, signal, 'readAsDataURL')
}
