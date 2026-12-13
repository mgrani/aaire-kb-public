// Why the prediction band widens off the data (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). The five flats are fitted by least squares and the
// fit is asked about a 600 m² villa. The vertical axis is the distance from
// the fitted line, price − ŷ(x), so the fitted line is the zero line and a
// ±21 k€ band is visible next to a ±178 k€ one on the same axes.
//
// Steps: 0 the residuals of the flats and the plug-in band ŷ ± 1.96 σ̂ ·
// 1 the villa and its plug-in interval · 2 least-squares fits to simulated
// new samples (five new prices at the same floor areas, noise N(0, σ̂²)):
// their slopes differ, they cross near the mean floor area and fan out ·
// 3 the band that also counts the uncertainty about w,
// ±1.96 σ̂ √(1 + 1/n + (x − x̄)² / Σ(xᵢ − x̄)²).
//
// params:
//   data:    [[m², k€], …] (default: the five flats of L04)
//   query:   x of the extrapolation case (default 600)
//   samples: number of simulated refits (default 20)
//
// σ̂ is the maximum-likelihood estimate RSS/n, as in ml/conditional-gaussian.
// The samples use a fixed seed, so the figure is the same on every load.

const NAVY = '#164374'
const TEAL = '#0083A1'
const AMBER = '#d97706'
const RULE = '#dde3ea'

const FLATS = [[40, 170], [60, 200], [80, 290], [100, 340], [120, 400]]

function ols(data) {
  const n = data.length
  const xb = data.reduce((s, d) => s + d[0], 0) / n
  const yb = data.reduce((s, d) => s + d[1], 0) / n
  let sxx = 0, sxy = 0
  for (const [x, y] of data) { sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb) }
  const b = sxy / sxx
  return { a: yb - b * xb, b, xb, sxx }
}

// mulberry32 with Box–Muller: a reproducible standard normal
function normals(seed) {
  let t = seed >>> 0
  const unif = () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
  return () => Math.sqrt(-2 * Math.log(1 - unif())) * Math.cos(2 * Math.PI * unif())
}

export async function mount(el, { d3, params, steps }) {
  const data = params.data ?? FLATS
  const q = params.query ?? 600
  const nSamples = params.samples ?? 20
  const n = data.length
  const f = ols(data)
  const predict = (x) => f.a + f.b * x
  const sigma = Math.sqrt(data.reduce((s, [x, y]) => s + (y - predict(x)) ** 2, 0) / n)
  const half = 1.96 * sigma
  const wide = (x) => 1.96 * sigma * Math.sqrt(1 + 1 / n + (x - f.xb) ** 2 / f.sxx)

  // refits: new prices from the fitted line plus fresh noise, fitted again;
  // stored as their distance from the fitted line, (a_s − a) + (b_s − b)·x
  const z = normals(20261206)
  const refits = d3.range(nSamples).map(() => {
    const g = ols(data.map(([x]) => [x, predict(x) + sigma * z()]))
    return (x) => (g.a - f.a) + (g.b - f.b) * x
  })

  const W = 720
  const H = 440
  const M = { top: 50, right: 24, bottom: 56, left: 78 }
  const xDom = [0, 650]
  const yMax = Math.ceil((wide(xDom[1]) * 1.12) / 50) * 50
  const x = d3.scaleLinear(xDom, [M.left, W - M.right])
  const y = d3.scaleLinear([-yMax, yMax], [H - M.bottom, M.top])

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', `Distance from the fitted line against floor area: plug-in band ±${Math.round(half)} k€ everywhere; refits to new samples fan out, ±${Math.round(wide(q))} k€ at ${q} m²`)

  const plot = svg.append('g')
  const cid = `eb-clip-${Math.random().toString(36).slice(2, 8)}`
  svg.append('clipPath').attr('id', cid).append('rect')
    .attr('x', M.left).attr('y', M.top).attr('width', W - M.left - M.right).attr('height', H - M.top - M.bottom)
  plot.attr('clip-path', `url(#${cid})`)

  // where the data lives
  plot.append('rect').attr('x', x(40)).attr('width', x(120) - x(40))
    .attr('y', M.top).attr('height', H - M.bottom - M.top).attr('fill', RULE).attr('opacity', 0.7)
  svg.append('text').attr('x', x(80)).attr('y', M.top + 18).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 14).text('flats')

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(7)).attr('font-size', 14).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).ticks(7)).attr('font-size', 14).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 17).text('floor area x (m²)')
  svg.append('text')
    .attr('transform', `translate(20,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 17).text('price − ŷ(x) (k€)')

  const caption = svg.append('text').attr('x', (M.left + W - M.right) / 2).attr('y', 26)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 18)

  const xs = d3.range(xDom[0], xDom[1] + 0.5, 650 / 200)

  // plug-in band and the fitted line (the zero line)
  plot.append('rect').attr('x', x(xDom[0])).attr('width', x(xDom[1]) - x(xDom[0]))
    .attr('y', y(half)).attr('height', y(-half) - y(half)).attr('fill', NAVY).attr('opacity', 0.2)
  plot.append('line').attr('x1', x(xDom[0])).attr('x2', x(xDom[1])).attr('y1', y(0)).attr('y2', y(0))
    .attr('stroke', NAVY).attr('stroke-width', 3)
  // legend in the empty lower left: the zero line is the fitted line
  const ly = y(-yMax) - 22
  svg.append('rect').attr('x', x(150)).attr('y', ly - 9).attr('width', 30).attr('height', 18)
    .attr('fill', NAVY).attr('opacity', 0.2)
  svg.append('line').attr('x1', x(150)).attr('x2', x(150) + 30).attr('y1', ly).attr('y2', ly)
    .attr('stroke', NAVY).attr('stroke-width', 3)
  svg.append('text').attr('x', x(150) + 38).attr('y', ly + 5).attr('fill', NAVY).attr('font-size', 15)
    .text(`fitted line ŷ = ${Math.round(f.a)} + ${f.b.toFixed(0)}x, plug-in band ± ${Math.round(half)} k€`)

  // refits (step 2)
  const fan = plot.append('g')
  for (const r of refits) {
    fan.append('line').attr('x1', x(xDom[0])).attr('x2', x(xDom[1]))
      .attr('y1', y(r(xDom[0]))).attr('y2', y(r(xDom[1])))
      .attr('stroke', AMBER).attr('stroke-width', 1.4).attr('stroke-opacity', 0.75)
  }

  // band with the uncertainty about w (step 3)
  const wideG = plot.append('g')
  for (const s of [1, -1]) {
    wideG.append('path').attr('d', d3.line().x((v) => x(v)).y((v) => y(s * wide(v)))(xs))
      .attr('fill', 'none').attr('stroke', AMBER).attr('stroke-width', 3).attr('stroke-dasharray', '8 5')
  }

  // the flats' residuals
  plot.append('g').selectAll('circle').data(data).join('circle')
    .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1] - predict(d[0]))).attr('r', 4.5)
    .attr('fill', TEAL).attr('stroke', '#ffffff').attr('stroke-width', 1)

  // the villa (steps 1–3)
  const bar = (g, hw, colour, dx) => g.append('path')
    .attr('d', `M${x(q) + dx - 7},${y(-hw)}H${x(q) + dx + 7}M${x(q) + dx},${y(-hw)}V${y(hw)}M${x(q) + dx - 7},${y(hw)}H${x(q) + dx + 7}`)
    .attr('stroke', colour).attr('stroke-width', 3.5).attr('fill', 'none')
  const villa = svg.append('g')
  bar(villa, half, NAVY, 0)
  villa.append('circle').attr('cx', x(q)).attr('cy', y(0)).attr('r', 6).attr('fill', '#ffffff')
    .attr('stroke', NAVY).attr('stroke-width', 3)
  villa.append('text').attr('x', x(q) + 10).attr('y', y(yMax) + 18).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 15).attr('font-weight', 'bold')
    .text(`${q} m² villa: ${d3.format(',')(Math.round(predict(q)))} ± ${Math.round(half)} k€`)
  const villaWide = svg.append('g')
  bar(villaWide, wide(q), AMBER, 0)
  villaWide.append('text').attr('x', x(q) - 14).attr('y', y(wide(q)) + 5).attr('text-anchor', 'end')
    .attr('fill', AMBER).attr('font-size', 15).attr('font-weight', 'bold')
    .text(`± ${Math.round(wide(q))} k€`)

  function render(step) {
    villa.attr('opacity', step >= 1 ? 1 : 0)
    fan.attr('opacity', step >= 2 ? 1 : 0)
    wideG.attr('opacity', step >= 3 ? 1 : 0)
    villaWide.attr('opacity', step >= 3 ? 1 : 0)
    caption.text(step >= 3
      ? 'Counting the uncertainty about w: the band grows with |x − x̄|'
      : step >= 2
        ? `Fits to ${nSamples} new samples of five prices at the same floor areas`
        : 'Distance from the fitted line: the plug-in band is equally wide everywhere')
  }
  const full = steps === 0
  render(full ? 3 : 0)
  return { setStep: (i) => render(full ? 3 : i) }
}
