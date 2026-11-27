export const requiredProfileName = 'Ingresá un nombre de usuario.'
export const normalizeProfileName = name => typeof name === 'string' ? name.trim() : ''

const minimumPasswordLength = 15
const maximumPasswordLength = 64
export const passwordRequirements = `Usá entre ${minimumPasswordLength} y ${maximumPasswordLength} caracteres, con al menos una mayúscula, una minúscula y un número. Podés incluir símbolos y espacios.`

export function getPasswordErrors(password) {
  if (typeof password !== 'string' || !password) return ['Ingresá tu contraseña.']
  const errors = []
  const length = [...password].length
  if (length < minimumPasswordLength)
    errors.push(`La contraseña debe tener al menos ${minimumPasswordLength} caracteres.`)
  if (length > maximumPasswordLength)
    errors.push(`La contraseña no puede superar los ${maximumPasswordLength} caracteres.`)
  if (!/\p{Lu}/u.test(password)) errors.push('Falta al menos una mayúscula.')
  if (!/\p{Ll}/u.test(password)) errors.push('Falta al menos una minúscula.')
  if (!/\p{Nd}/u.test(password)) errors.push('Falta al menos un número.')
  return errors
}
