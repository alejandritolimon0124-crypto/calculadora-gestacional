import { useEffect, useRef, useState } from 'react'
import { createVault, gestationOn, openVault, saveVault, VAULT_KEY } from './doctorVault'
import ClinicalReferences from './ClinicalReferences'
import './DoctorTracker.css'

const today = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
const emptyForm = () => ({ name: '', referenceDate: today(), weeks: '', days: '0' })
const formatDate = date => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)

export default function DoctorTracker() {
  const [exists, setExists] = useState(() => Boolean(localStorage.getItem(VAULT_KEY)))
  const [session, setSession] = useState(null)
  const [passphrase, setPassphrase] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [view, setView] = useState('patients')
  const [now, setNow] = useState(new Date())
  const hiddenAt = useRef(null)

  useEffect(() => {
    const refresh = () => setNow(new Date())
    const onVisibility = () => {
      if (document.hidden) hiddenAt.current = Date.now()
      else {
        refresh()
        if (hiddenAt.current && Date.now() - hiddenAt.current > 5 * 60 * 1000) setSession(null)
        hiddenAt.current = null
      }
    }
    const timer = setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', onVisibility)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility) }
  }, [])

  async function unlock(event) {
    event.preventDefault()
    setError('')
    try {
      if (!exists && (!/^[A-Za-z0-9]{4}$/.test(passphrase) || passphrase !== repeat)) {
        throw new Error('Usa 4 letras o números y confirma la clave.')
      }
      const opened = exists ? await openVault(passphrase) : await createVault(passphrase)
      setSession(opened)
      setExists(true)
      setPassphrase('')
      setRepeat('')
      setNow(new Date())
    } catch {
      setError(exists ? 'No se pudo abrir el registro. Revisa tu clave o el respaldo guardado.' : 'Usa exactamente 4 letras o números iguales en ambos campos.')
    }
  }

  async function updateRecords(next) {
    try {
      await saveVault(next, session.key, session.salt)
      setSession(previous => ({ ...previous, records: next }))
      setError('')
      return true
    } catch {
      setError('No se pudieron guardar los cambios en este dispositivo. Exporta un respaldo y revisa el espacio disponible.')
      return false
    }
  }

  async function savePatient(event) {
    event.preventDefault()
    const name = form.name.trim()
    const weeks = Number(form.weeks)
    const days = Number(form.days)
    if (!name || name.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(form.referenceDate) || form.referenceDate > today() ||
      !Number.isInteger(weeks) || weeks < 0 || weeks > 42 || !Number.isInteger(days) || days < 0 || days > 6) {
      setError('Revisa el nombre, la fecha y las semanas (0–42) y días (0–6).')
      return
    }
    const previous = editing ? session.records.find(item => item.id === editing) : null
    const record = { ...previous, id: editing || crypto.randomUUID(), name, referenceDate: form.referenceDate, weeks, days }
    const next = editing ? session.records.map(item => item.id === editing ? record : item) : [...session.records, record]
    if (await updateRecords(next)) { setForm(emptyForm()); setEditing(null); setNow(new Date()) }
  }

  async function removePatient(record) {
    if (!window.confirm(`¿Eliminar el seguimiento de ${record.name} de este dispositivo?`)) return
    await updateRecords(session.records.filter(item => item.id !== record.id))
  }

  async function saveMeasurement(patientId, measurement, sex) {
    const next = session.records.map(record => record.id === patientId ? { ...record, sex, weights: [...(record.weights || []), measurement] } : record)
    return updateRecords(next)
  }

  async function removeMeasurement(patientId, measurementId) {
    const record = session.records.find(item => item.id === patientId)
    if (!record || !window.confirm('¿Eliminar esta medición de peso?')) return
    const next = session.records.map(item => item.id === patientId ? { ...item, weights: (item.weights || []).filter(weight => weight.id !== measurementId) } : item)
    await updateRecords(next)
  }

  function exportBackup() {
    const raw = localStorage.getItem(VAULT_KEY)
    if (!raw) return
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `seguimiento-embarazos-${today()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  async function importBackup(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      if (file.size > 1024 * 1024) throw new Error('Archivo demasiado grande.')
      const raw = await file.text()
      if (!passphrase) throw new Error('Escribe primero la clave del respaldo.')
      const vault = JSON.parse(raw)
      if (vault.version !== 1 || !vault.salt || !vault.iv || !vault.data) throw new Error('Formato inválido.')
      const opened = await openVault(passphrase, vault)
      if (localStorage.getItem(VAULT_KEY) && !window.confirm('Esto reemplazará el registro actual de este dispositivo. ¿Continuar?')) return
      localStorage.setItem(VAULT_KEY, raw)
      setSession(opened)
      setExists(true)
      setPassphrase('')
      setError('')
    } catch {
      setError('No se pudo importar. Escribe la clave de ese respaldo y verifica el archivo.')
    }
  }

  const records = session?.records || []
  const visible = records.filter(record => record.name.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es')))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))

  return <div className="doctor-tracker">
    <header className="tracker-header"><a href="./" className="tracker-back">← Calculadora</a><img className="tracker-brand" src="./lookadoc-logo.jpg" alt="LookaDoc" /></header>
    <main className="tracker-main">
      <div className="tracker-intro"><span className="tracker-kicker">REGISTRO PRIVADO</span><h1>Calculadora gestacional</h1></div>
      {!session ? <div className="tracker-panel tracker-lock"><h2>{exists ? 'Abrir registro' : 'Crear registro privado'}</h2><p>Los nombres y fechas se cifran en este dispositivo. La clave no se guarda ni se puede recuperar.</p><form onSubmit={unlock}><label htmlFor="vault-pass">Clave de acceso{!exists ? ' (4 letras o números)' : ''}</label><input id="vault-pass" type="password" autoComplete="off" minLength={exists ? 1 : 4} maxLength={exists ? undefined : 4} pattern={exists ? undefined : '[A-Za-z0-9]{4}'} required value={passphrase} onChange={event => setPassphrase(event.target.value)} />{!exists && <><label htmlFor="vault-repeat">Confirma la clave</label><input id="vault-repeat" type="password" autoComplete="off" minLength="4" maxLength="4" pattern="[A-Za-z0-9]{4}" required value={repeat} onChange={event => setRepeat(event.target.value)} /></>}<button type="submit" className="tracker-primary">{exists ? 'Abrir registro' : 'Crear registro'}</button></form><label className="tracker-file">Importar respaldo cifrado<input type="file" accept="application/json,.json" onChange={importBackup} /></label></div> : <>
        <div className="tracker-views" role="tablist" aria-label="Vista médica"><button type="button" role="tab" aria-selected={view === 'patients'} onClick={() => setView('patients')}>Mis pacientes</button><button type="button" role="tab" aria-selected={view === 'references'} onClick={() => setView('references')}>Percentiles</button></div>
        {view === 'patients' ? <>
        <div className="tracker-toolbar"><strong>{records.length} {records.length === 1 ? 'paciente' : 'pacientes'}</strong><div><button type="button" onClick={exportBackup}>Exportar respaldo</button><button type="button" onClick={() => { setSession(null); setEditing(null); setForm(emptyForm()) }}>Bloquear</button></div></div>
        <div className="tracker-layout"><section className="tracker-panel"><h2>{editing ? 'Editar seguimiento' : 'Agregar paciente'}</h2><form onSubmit={savePatient} className="tracker-form"><label htmlFor="patient-name">Nombre</label><input id="patient-name" maxLength="100" required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /><label htmlFor="reference-date">Fecha de la valoración</label><input id="reference-date" type="date" max={today()} required value={form.referenceDate} onChange={event => setForm({ ...form, referenceDate: event.target.value })} /><div className="tracker-pair"><div><label htmlFor="reference-weeks">Semanas en esa fecha</label><input id="reference-weeks" type="number" min="0" max="42" inputMode="numeric" required value={form.weeks} onChange={event => setForm({ ...form, weeks: event.target.value })} /></div><div><label htmlFor="reference-days">Días</label><input id="reference-days" type="number" min="0" max="6" inputMode="numeric" required value={form.days} onChange={event => setForm({ ...form, days: event.target.value })} /></div></div><button className="tracker-primary" type="submit">{editing ? 'Guardar cambios' : 'Guardar paciente'}</button>{editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm()) }}>Cancelar edición</button>}</form></section>
        <section className="tracker-list"><label htmlFor="patient-search">Buscar paciente</label><input id="patient-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nombre" />{visible.length ? visible.map(record => { const current = gestationOn(record, now); return <article className="tracker-patient" key={record.id}><div className="tracker-patient-top"><h2>{record.name}</h2><strong>{current.weeks} sem {current.days} días</strong></div><p>Valoración: {formatDate(new Date(`${record.referenceDate}T12:00:00Z`))} · {record.weeks} sem {record.days} días</p><p>Fecha probable de parto: {formatDate(current.due)}</p><div className="tracker-patient-actions"><button type="button" onClick={() => { setEditing(record.id); setForm({ name: record.name, referenceDate: record.referenceDate, weeks: String(record.weeks), days: String(record.days) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Editar</button><button type="button" onClick={() => removePatient(record)}>Eliminar</button></div></article> }) : <p className="tracker-empty">{records.length ? 'Sin coincidencias.' : 'Todavía no hay pacientes guardadas.'}</p>}</section></div>
        </> : <ClinicalReferences patients={records} onSaveMeasurement={saveMeasurement} onRemoveMeasurement={removeMeasurement} />}
      </>}
      {error && <p className="tracker-error" role="alert">{error}</p>}
    </main>
  </div>
}
