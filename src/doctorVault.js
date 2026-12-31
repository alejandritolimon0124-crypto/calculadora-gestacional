export const VAULT_KEY = 'gestacion:medico:v1'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toBase64 = bytes => btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
const fromBase64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0))

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export function readVault() {
  const raw = localStorage.getItem(VAULT_KEY)
  if (!raw) return null
  const vault = JSON.parse(raw)
  if (vault.version !== 1 || !vault.salt || !vault.iv || !vault.data) throw new Error('El respaldo guardado no tiene un formato válido.')
  return vault
}

export async function openVault(passphrase, vault = readVault()) {
  if (!vault) throw new Error('No hay un registro guardado en este dispositivo.')
  const key = await deriveKey(passphrase, fromBase64(vault.salt))
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(vault.iv) }, key, fromBase64(vault.data))
  const records = JSON.parse(decoder.decode(plain))
  if (!Array.isArray(records) || records.some(record =>
    typeof record.id !== 'string' || typeof record.name !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(record.referenceDate) ||
    !Number.isInteger(record.weeks) || !Number.isInteger(record.days)
  )) throw new Error('El registro guardado no tiene un formato válido.')
  return { key, salt: vault.salt, records }
}

export async function createVault(passphrase) {
  if (readVault()) throw new Error('Ya existe un registro en este dispositivo.')
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
  const key = await deriveKey(passphrase, fromBase64(salt))
  await saveVault([], key, salt)
  return { key, salt, records: [] }
}

export async function saveVault(records, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(records)))
  localStorage.setItem(VAULT_KEY, JSON.stringify({ version: 1, salt, iv: toBase64(iv), data: toBase64(new Uint8Array(encrypted)) }))
}

export function gestationOn(record, date = new Date()) {
  const [year, month, day] = record.referenceDate.split('-').map(Number)
  const elapsed = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(year, month - 1, day)) / 86400000)
  const total = Math.max(0, record.weeks * 7 + record.days + elapsed)
  const due = new Date(Date.UTC(year, month - 1, day + 280 - record.weeks * 7 - record.days))
  return { weeks: Math.floor(total / 7), days: total % 7, due }
}
