import test from 'node:test'
import assert from 'node:assert/strict'
import { dopplerCentiles, efwCentiles, gestationalAge, ntReference, percentilePosition } from './clinicalRefs.js'

test('WHO fetal weight matches the published 40-week median and respects fetal sex', () => {
  assert.ok(Math.abs(efwCentiles(40)[50] - 3617) < 1)
  assert.ok(efwCentiles(40, 'female')[50] < efwCentiles(40, 'male')[50])
  assert.ok(efwCentiles(30, 'unknown')[10] < efwCentiles(30, 'unknown')[90])
  assert.equal(efwCentiles(13.9), null)
  assert.equal(efwCentiles(40.1), null)
})

test('FMF Doppler references and exact gestational days', () => {
  assert.equal(gestationalAge(30, 3), 30 + 3 / 7)
  assert.equal(dopplerCentiles(30, 'ua')[50], 1.007)
  assert.equal(dopplerCentiles(30, 'mca')[50], 1.924)
  assert.equal(dopplerCentiles(30, 'cpr')[50], 1.924)
  assert.equal(dopplerCentiles(19.9, 'ua'), null)
  assert.equal(gestationalAge(30, 7), NaN)
})

test('nuchal translucency reference follows CRL limits', () => {
  assert.deepEqual(ntReference(45), { 50: 1.2, 95: 2.1 })
  assert.deepEqual(ntReference(84), { 50: 1.9, 95: 2.7 })
  assert.equal(ntReference(44), null)
  assert.equal(percentilePosition(2.8, ntReference(84)), '>P95')
})
