import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceManualGestation, calendarDaysBetween } from './gestationClock.js'

test('manual gestation advances across weeks', () => {
  assert.deepEqual(advanceManualGestation(12, 6, '2026-12-27', '2026-12-29'), { weeks: 13, days: 1 })
})

test('calendar days do not drift at daylight-saving changes', () => {
  assert.equal(calendarDaysBetween('2026-03-07', '2026-03-09'), 2)
})
