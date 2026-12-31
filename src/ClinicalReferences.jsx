import { useState } from 'react'
import { DOPPLER_SOURCE, dopplerCentiles, EFW_COEFFICIENTS, efwCentiles, EFW_SOURCE, gestationalAge, NT_SOURCE, ntReference, percentilePosition } from './clinicalRefs'
import './ClinicalReferences.css'

const format = (value, digits = 2) => Number(value).toLocaleString('es-MX', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const measurement = value => value === '' ? null : Number(value)

function PercentileChart({ label, range, centilesAt, age, value, points = [], unit }) {
  const samples = Array.from({ length: 53 }, (_, index) => range[0] + (range[1] - range[0]) * index / 52)
    .map(x => ({ x, values: centilesAt(x) })).filter(item => item.values)
  const keys = Object.keys(samples[0]?.values || {})
  if (!keys.length) return null
  const allValues = samples.flatMap(item => Object.values(item.values))
  if (Number.isFinite(value) && value > 0) allValues.push(value)
  allValues.push(...points.filter(point => Number.isFinite(point.y) && point.y > 0).map(point => point.y))
  const yMin = Math.min(...allValues) * 0.85
  const yMax = Math.max(...allValues) * 1.09
  const px = x => 36 + (x - range[0]) / (range[1] - range[0]) * 536
  const py = y => 208 - (y - yMin) / (yMax - yMin) * 178
  const line = key => samples.map((item, index) => `${index ? 'L' : 'M'}${px(item.x).toFixed(1)} ${py(item.values[key]).toFixed(1)}`).join(' ')
  const lower = keys.includes('10') ? '10' : keys[0]
  const upper = keys.includes('90') ? '90' : keys.at(-1)
  const band = `${samples.map((item, index) => `${index ? 'L' : 'M'}${px(item.x).toFixed(1)} ${py(item.values[upper]).toFixed(1)}`).join(' ')} ${samples.slice().reverse().map(item => `L${px(item.x).toFixed(1)} ${py(item.values[lower]).toFixed(1)}`).join(' ')} Z`
  const validPoint = Number.isFinite(value) && value > 0 && Number.isFinite(age) && age >= range[0] && age <= range[1]
  return <div className="clinical-chart" role="img" aria-label={`${label}: curvas percentilares y ${validPoint ? 'punto de la medición' : 'sin medición'}`}>
    <svg viewBox="0 0 600 240" preserveAspectRatio="xMidYMid meet">
      {[0, 0.5, 1].map(t => <g key={t}><line x1="36" x2="572" y1={py(yMin + (yMax - yMin) * t)} y2={py(yMin + (yMax - yMin) * t)} stroke="#dbe8f0" /><text x="30" y={py(yMin + (yMax - yMin) * t) + 4} textAnchor="end">{format(yMin + (yMax - yMin) * t, unit === 'g' ? 0 : 1)}</text></g>)}
      <path d={band} fill="#d6eff6" opacity="0.8" />
      {keys.map((key, index) => <g key={key}><path d={line(key)} fill="none" stroke={index === 0 ? '#72a9bc' : index === keys.length - 1 ? '#72a9bc' : '#116b95'} strokeWidth={index === 1 ? 2.5 : 1.5} /><text x="575" y={py(samples.at(-1).values[key]) + 4} fill="#145c78">P{key}</text></g>)}
      {points.filter(point => point.x >= range[0] && point.x <= range[1] && point.y > 0).map((point, index) => <circle key={index} cx={px(point.x)} cy={py(point.y)} r="4" fill="#0c557f" stroke="white" strokeWidth="2" />)}
      {validPoint && <g><line x1={px(age)} x2={px(age)} y1="26" y2="208" stroke="#cc6272" strokeDasharray="4 4" /><circle cx={px(age)} cy={py(value)} r="7" fill="#cf536b" stroke="white" strokeWidth="3" /></g>}
      <line x1="36" x2="572" y1="208" y2="208" stroke="#9fb8c8" />
      {[range[0], (range[0] + range[1]) / 2, range[1]].map(x => <text key={x} x={px(x)} y="229" textAnchor="middle">{format(x, 0)}</text>)}
    </svg>
    <span>{unit} · {range[0]}–{range[1]} {label === 'Translucencia nucal' ? 'mm LCR' : 'semanas'}</span>
  </div>
}

function ReferenceTable({ centiles, unit, value, decimals = 2 }) {
  if (!centiles) return null
  const entries = Object.entries(centiles)
  return <div className="clinical-reference-table"><table><caption>Valores de referencia para la edad seleccionada</caption><thead><tr>{entries.map(([percentile]) => <th key={percentile} scope="col">P{percentile}</th>)}</tr></thead><tbody><tr>{entries.map(([percentile, amount]) => <td key={percentile}>{format(amount, decimals)} {unit}</td>)}</tr></tbody></table>{Number.isFinite(value) && value > 0 && <strong className="clinical-position">Medición: {format(value, decimals)} {unit} · {percentilePosition(value, centiles)}</strong>}</div>
}

export default function ClinicalReferences({ patients, onSaveMeasurement, onRemoveMeasurement }) {
  const [tab, setTab] = useState('weight')
  const [weeks, setWeeks] = useState('30')
  const [days, setDays] = useState('0')
  const [sex, setSex] = useState('unknown')
  const [weight, setWeight] = useState('')
  const [patientId, setPatientId] = useState('')
  const [crl, setCrl] = useState('')
  const [nt, setNt] = useState('')
  const [ua, setUa] = useState('')
  const [mca, setMca] = useState('')
  const [saveStatus, setSaveStatus] = useState('')
  const age = gestationalAge(weeks, days)
  const selected = patients.find(patient => patient.id === patientId)
  const efw = efwCentiles(age, sex)
  const measuredWeight = measurement(weight)
  const ntValues = ntReference(crl)
  const ntValue = measurement(nt)
  const uaValue = measurement(ua)
  const mcaValue = measurement(mca)
  const cprValue = uaValue > 0 && mcaValue > 0 ? mcaValue / uaValue : null
  const savedPoints = (selected?.weights || []).map(item => ({ x: gestationalAge(item.weeks, item.days), y: item.grams }))

  async function saveWeight() {
    if (!patientId || !efw || !Number.isFinite(measuredWeight) || measuredWeight <= 0 || measuredWeight > 7000) return
    const saved = await onSaveMeasurement(patientId, { id: crypto.randomUUID(), weeks: Number(weeks), days: Number(days), grams: measuredWeight, measuredOn: new Date().toISOString().slice(0, 10) }, sex)
    setSaveStatus(saved ? 'Peso guardado en el registro cifrado.' : 'No se pudo guardar el peso.')
  }

  return <section className="clinical-tools" aria-label="Referencias clínicas">
    <div className="clinical-tabs" role="tablist" aria-label="Tipo de referencia">
      {[['weight', 'Peso fetal'], ['doppler', 'Doppler'], ['nt', 'Translucencia nucal']].map(([key, title]) => <button key={key} role="tab" aria-selected={tab === key} type="button" onClick={() => setTab(key)}>{title}</button>)}
    </div>
    {tab !== 'nt' && <div className="clinical-age"><label>Semanas<input type="number" min="0" max="42" inputMode="numeric" value={weeks} onChange={event => setWeeks(event.target.value)} /></label><label>Días<input type="number" min="0" max="6" inputMode="numeric" value={days} onChange={event => setDays(event.target.value)} /></label></div>}
    {tab === 'weight' && <div className="clinical-pane">
      <div className="clinical-fields"><label>Sexo fetal<select value={sex} onChange={event => setSex(event.target.value)}><option value="unknown">Desconocido</option><option value="female">Femenino</option><option value="male">Masculino</option></select></label><label>Peso estimado por ultrasonido (g)<input type="number" min="1" max="7000" inputMode="decimal" value={weight} onChange={event => setWeight(event.target.value)} /></label></div>
      {efw ? <><div className="clinical-range"><span>Referencia P10–P90</span><strong>{format(efw[10], 0)}–{format(efw[90], 0)} g</strong></div><ReferenceTable centiles={efw} unit="g" value={measuredWeight} decimals={0} /><PercentileChart label="Peso fetal" range={[14, 40]} centilesAt={x => efwCentiles(x, sex)} age={age} value={measuredWeight} points={savedPoints} unit="g" /></> : <p className="clinical-limit">Referencia disponible entre 14+0 y 40+0 semanas.</p>}
      <div className="clinical-save"><label>Paciente<select value={patientId} onChange={event => { const patient = patients.find(item => item.id === event.target.value); setPatientId(event.target.value); setSex(patient?.sex || 'unknown'); setSaveStatus('') }}><option value="">Sin asociar</option>{patients.map(patient => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select></label><button type="button" disabled={!patientId || !efw || !Number.isFinite(measuredWeight) || measuredWeight <= 0 || measuredWeight > 7000} onClick={saveWeight}>Guardar medición</button></div>{saveStatus && <p role="status">{saveStatus}</p>}
      {selected?.weights?.length > 0 && <div className="clinical-reference-table"><table><caption>Mediciones de {selected.name}</caption><thead><tr><th>Fecha</th><th>Edad</th><th>Peso</th><th>Posición</th><th>Acción</th></tr></thead><tbody>{selected.weights.slice().sort((a, b) => a.weeks * 7 + a.days - b.weeks * 7 - b.days).map(item => <tr key={item.id}><td>{item.measuredOn}</td><td>{item.weeks}+{item.days}</td><td>{format(item.grams, 0)} g</td><td>{percentilePosition(item.grams, efwCentiles(gestationalAge(item.weeks, item.days), sex) || {}) || 'Fuera de rango'}</td><td><button className="clinical-delete" type="button" onClick={() => onRemoveMeasurement(patientId, item.id)} aria-label={`Eliminar peso de ${item.weeks} semanas ${item.days} días`}>×</button></td></tr>)}</tbody></table></div>}
      <p className="clinical-source">Referencia OMS, peso fetal estimado, embarazo único. Percentil mostrado como intervalo entre curvas publicadas. <a href={EFW_SOURCE} target="_blank" rel="noreferrer">Estudio</a> · <a href={EFW_COEFFICIENTS} target="_blank" rel="noreferrer">Coeficientes</a></p>
    </div>}
    {tab === 'doppler' && <div className="clinical-pane"><div className="clinical-fields"><label>IP arteria umbilical<input type="number" min="0" step="0.01" inputMode="decimal" value={ua} onChange={event => setUa(event.target.value)} /></label><label>IP cerebral media<input type="number" min="0" step="0.01" inputMode="decimal" value={mca} onChange={event => setMca(event.target.value)} /></label></div>{age >= 20 && age <= 41 ? <div className="clinical-doppler-grid">{[['ua', 'Arteria umbilical', uaValue], ['mca', 'Cerebral media', mcaValue], ['cpr', 'Índice cerebroplacentario', cprValue]].map(([kind, title, value]) => <div className="clinical-measure" key={kind}><h3>{title}</h3>{kind === 'cpr' && <p>IP cerebral media ÷ IP umbilical</p>}<ReferenceTable centiles={dopplerCentiles(age, kind)} unit="IP" value={value} /><PercentileChart label={title} range={[20, 41]} centilesAt={x => dopplerCentiles(x, kind)} age={age} value={value} unit="IP" /></div>)}</div> : <p className="clinical-limit">Referencia disponible entre 20+0 y 41+0 semanas.</p>}<p className="clinical-source">FMF, IP de arterias y cociente cerebroplacentario. Curvas semanales interpoladas; la posición se expresa como intervalo percentilar, no como percentil exacto. <a href={DOPPLER_SOURCE} target="_blank" rel="noreferrer">Fuente</a></p></div>}
    {tab === 'nt' && <div className="clinical-pane"><div className="clinical-fields"><label>Longitud cráneo-rabadilla (mm)<input type="number" min="45" max="84" step="0.1" inputMode="decimal" value={crl} onChange={event => setCrl(event.target.value)} /></label><label>Translucencia nucal (mm)<input type="number" min="0" max="12" step="0.1" inputMode="decimal" value={nt} onChange={event => setNt(event.target.value)} /></label></div>{ntValues ? <><ReferenceTable centiles={ntValues} unit="mm" value={ntValue} decimals={1} /><PercentileChart label="Translucencia nucal" range={[45, 84]} centilesAt={x => ntReference(x)} age={Number(crl)} value={ntValue} unit="mm" /><p className="clinical-limit">La mediana y P95 son una interpolación orientativa entre los extremos publicados; no equivale al cálculo de riesgo combinado.</p></> : <p className="clinical-limit">Ingresa una LCR entre 45 y 84 mm para ver la referencia.</p>}<p className="clinical-source">Referencia de translucencia nucal según LCR. <a href={NT_SOURCE} target="_blank" rel="noreferrer">Fuente</a></p></div>}
  </section>
}
