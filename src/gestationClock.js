const DAY = 86400000

export function calendarDaysBetween(start, end) {
  const first = new Date(`${start}T12:00:00`)
  const last = new Date(`${end}T12:00:00`)
  return Math.round((Date.UTC(last.getFullYear(), last.getMonth(), last.getDate()) - Date.UTC(first.getFullYear(), first.getMonth(), first.getDate())) / DAY)
}

export function advanceManualGestation(weeks, days, referenceDate, today) {
  const elapsed = Math.max(0, calendarDaysBetween(referenceDate, today))
  const total = Number(weeks) * 7 + Number(days) + elapsed
  return { weeks: Math.floor(total / 7), days: total % 7 }
}
