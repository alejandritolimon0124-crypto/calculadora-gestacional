import test from 'node:test'
import assert from 'node:assert/strict'
import { createVault, gestationOn, openVault, saveVault, VAULT_KEY } from './doctorVault.js'

test('gestation advances by calendar days across a month boundary', () => {
  const record = { referenceDate: '2026-11-30', weeks: 12, days: 5 }
  const result = gestationOn(record, new Date('2026-12-03T12:00:00Z'))
  assert.deepEqual([result.weeks, result.days], [13, 1])
  assert.equal(result.due.toISOString().slice(0, 10), '2027-06-09')
})

test('vault encrypts records and rejects a wrong key', async () => {
  const values = new Map()
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const session = await createVault('clave de prueba suficientemente larga')
  const records = [{ id: '1', name: 'Paciente de prueba', referenceDate: '2026-12-01', weeks: 20, days: 2 }]
  await saveVault(records, session.key, session.salt)
  assert.ok(!values.get(VAULT_KEY).includes('Paciente de prueba'))
  assert.deepEqual((await openVault('clave de prueba suficientemente larga')).records, records)
  await assert.rejects(openVault('clave incorrecta'))
  delete globalThis.localStorage
})
