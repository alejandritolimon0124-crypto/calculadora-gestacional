// WHO Fetal Growth Study coefficients published by Carvalho, Kiserud and Piaggio.
// Each row models ln(EFW in g) = b0 + b1*GA + ... + b4*GA^4, GA in exact weeks.
const efwCoefficients = {
  unknown: {
    5: [-0.162057103557898, 0.393965369913166, -0.00579733056422172, 0.0000255319128239087, 0],
    10: [-0.0455887642525626, 0.389314052082164, -0.00574527674062641, 0.0000265557891064333, 0],
    50: [0.157310086966445, 0.383067935520509, -0.00554046846639963, 0.0000246570062800598, 0],
    90: [0.353142227490073, 0.376486874470206, -0.00528742945785833, 0.0000214760212556463, 0],
    95: [0.285025055968914, 0.390621472299378, -0.00582929182402995, 0.0000279088693116937, 0],
  },
  female: {
    5: [-0.0356552265566936, 0.376064209229977, -0.00496950115937874, 0.0000100880399508847, 0.0000000887897379966417],
    10: [0.155170122624531, 0.356594762998776, -0.00401282727802378, -0.0000114891004630409, 0.000000291905926442287],
    50: [0.247277418113423, 0.370440200280727, -0.00507278668575342, 0.0000179658724333519, 0.0000000317102018612384],
    90: [0.286538459425835, 0.387048945293849, -0.00606592437416756, 0.0000419335923075893, -0.000000164397771502855],
    95: [0.381320788764689, 0.376613696575359, -0.00528117982372732, 0.0000181818929490566, 0.0000000760085577423407],
  },
  male: {
    5: [-0.264562353403465, 0.412210701662848, -0.00659353966698675, 0.0000387085414793403, -0.0000000592167006518022],
    10: [-0.0631025226657407, 0.390993877846881, -0.00560764189001381, 0.0000190944627895524, 0.0000000884241803692905],
    50: [0.222999048464601, 0.372888830200871, -0.00482835487505679, 0.00000538927935557086, 0.000000172630247811947],
    90: [0.240213697127957, 0.391178494734445, -0.00579538706713982, 0.0000275733050639858, -0.0000000190970772277149],
    95: [0.238080920038937, 0.394765675971259, -0.00581267491399174, 0.0000231531669571156, 0.0000000685345268671191],
  },
}

export const EFW_SOURCE = 'https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002220'
export const EFW_COEFFICIENTS = 'https://github.com/jcarvalho45/whoFetalGrowth'
export const DOPPLER_SOURCE = 'https://doi.org/10.1002/uog.20157'
export const NT_SOURCE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3279164/'

export function gestationalAge(weeks, days) {
  const w = Number(weeks)
  const d = Number(days)
  return Number.isInteger(w) && Number.isInteger(d) && d >= 0 && d <= 6 ? w + d / 7 : NaN
}

export function efwCentiles(age, sex = 'unknown') {
  if (!Number.isFinite(age) || age < 14 || age > 40) return null
  const table = efwCoefficients[sex] || efwCoefficients.unknown
  return Object.fromEntries(Object.entries(table).map(([percentile, coefficients]) => {
    const logWeight = coefficients.reduce((sum, coefficient, index) => sum + coefficient * age ** index, 0)
    return [Number(percentile), Math.exp(logWeight)]
  }))
}

// FMF Table 2, weekly P10/P50/P90 for UA-PI and MCA-PI, P25/P50/P90 for CPR.
const dopplerRows = [
  [20, 1.007, 1.218, 1.472, 1.227, 1.486, 1.800, 1.059, 1.212, 1.567],
  [21, 0.990, 1.197, 1.446, 1.278, 1.540, 1.855, 1.059, 1.289, 1.657],
  [22, 0.973, 1.176, 1.420, 1.330, 1.595, 1.913, 1.201, 1.367, 1.750],
  [23, 0.956, 1.155, 1.395, 1.381, 1.651, 1.973, 1.273, 1.447, 1.845],
  [24, 0.938, 1.134, 1.370, 1.430, 1.705, 2.033, 1.345, 1.526, 1.942],
  [25, 0.920, 1.113, 1.346, 1.476, 1.757, 2.091, 1.415, 1.605, 2.038],
  [26, 0.901, 1.092, 1.322, 1.517, 1.805, 2.147, 1.482, 1.680, 2.132],
  [27, 0.883, 1.070, 1.298, 1.553, 1.848, 2.198, 1.545, 1.751, 2.223],
  [28, 0.864, 1.049, 1.274, 1.580, 1.883, 2.243, 1.602, 1.817, 2.309],
  [29, 0.846, 1.028, 1.251, 1.599, 1.909, 2.278, 1.651, 1.875, 2.388],
  [30, 0.827, 1.007, 1.228, 1.607, 1.924, 2.303, 1.692, 1.924, 2.457],
  [31, 0.807, 0.986, 1.205, 1.603, 1.926, 2.316, 1.722, 1.962, 2.516],
  [32, 0.788, 0.965, 1.182, 1.586, 1.915, 2.314, 1.740, 1.988, 2.562],
  [33, 0.769, 0.944, 1.160, 1.555, 1.889, 2.296, 1.745, 2.000, 2.593],
  [34, 0.749, 0.923, 1.137, 1.511, 1.848, 2.260, 1.736, 1.997, 2.607],
  [35, 0.730, 0.902, 1.115, 1.453, 1.791, 2.207, 1.713, 1.979, 2.603],
  [36, 0.710, 0.881, 1.093, 1.382, 1.718, 2.136, 1.676, 1.944, 2.579],
  [37, 0.691, 0.860, 1.071, 1.300, 1.633, 2.048, 1.624, 1.894, 2.537],
  [38, 0.671, 0.839, 1.050, 1.208, 1.532, 1.943, 1.558, 1.827, 2.474],
  [39, 0.651, 0.818, 1.028, 1.108, 1.421, 1.823, 1.480, 1.747, 2.392],
  [40, 0.631, 0.797, 1.006, 1.002, 1.302, 1.691, 1.391, 1.653, 2.291],
  [41, 0.612, 0.776, 0.985, 0.894, 1.177, 1.548, 1.294, 1.547, 2.174],
]

export function dopplerCentiles(age, kind) {
  if (!Number.isFinite(age) || age < 20 || age > 41) return null
  const lower = dopplerRows[Math.floor(age) - 20]
  const upper = dopplerRows[Math.min(Math.ceil(age), 41) - 20]
  const t = age - Math.floor(age)
  const columns = kind === 'ua' ? [1, 2, 3] : kind === 'mca' ? [4, 5, 6] : kind === 'cpr' ? [7, 8, 9] : null
  if (!columns) return null
  const percentiles = kind === 'cpr' ? [25, 50, 90] : [10, 50, 90]
  return Object.fromEntries(columns.map((column, index) => [percentiles[index], lower[column] + (upper[column] - lower[column]) * t]))
}

export function ntReference(crl) {
  const value = Number(crl)
  if (!Number.isFinite(value) || value < 45 || value > 84) return null
  const fraction = (value - 45) / 39
  return { 50: 1.2 + 0.7 * fraction, 95: 2.1 + 0.6 * fraction }
}

export function percentilePosition(value, centiles) {
  const points = Object.entries(centiles).map(([p, v]) => [Number(p), v]).sort((a, b) => a[0] - b[0])
  if (!Number.isFinite(value) || value <= 0 || points.length < 2) return null
  if (value < points[0][1]) return `<P${points[0][0]}`
  if (value > points.at(-1)[1]) return `>P${points.at(-1)[0]}`
  for (let index = 1; index < points.length; index++) {
    if (value <= points[index][1]) return `P${points[index - 1][0]}–P${points[index][0]}`
  }
  return null
}
