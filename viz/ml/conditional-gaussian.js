// Linear regression as a conditional distribution p(y | x) = N(w·x, σ²), on
// house prices (docs/PEDAGOGIC_CONCEPT.md, Principle 6 tier 2): flats of
// 40–120 m²; the fitted line is the mean of a Gaussian at every x.
// Steps: 0 data · 1 fitted line · 2 bells. (The extrapolation to the villa
// is ml/extrapolation-band.)
//
// params:
//   data:    [[m², k€], …]                 (default: the five flats of L04, fixed)
//   bellsAt: x positions of the bells      (default [50, 80, 110])
//
// The fit and σ̂ (maximum likelihood, RSS/n) are computed here from the data,
// so the numbers on the slide can be checked against it.

const NAVY = '#164374'
const TEAL = '#0083A1'

// Per-instance ids: a deck may mount this figure twice, and url(#id)
// resolves to the first element with that id.
let instances = 0

const FLATS = [[40, 170], [60, 200], [80, 290], [100, 340], [120, 400]]

function fit(data) {
  const n = data.length
  const xb = data.reduce((s, d) => s + d[0], 0) / n
  const yb = data.reduce((s, d) => s + d[1], 0) / n
  let sxx = 0, sxy = 0
  for (const [x, y] of data) { sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb) }
  const w1 = sxy / sxx
  const w0 = yb - w1 * xb
  const rss = data.reduce((s, [x, y]) => s + (y - w0 - w1 * x) ** 2, 0)
  const sigma = Math.sqrt(rss / n) // the peak of the likelihood in σ²: RSS/n
  return { w0, w1, sigma, predict: (x) => w0 + w1 * x }
}

export async function mount(el, { d3, params, steps }) {
  const data = params.data ?? FLATS
  const bellsAt = params.bellsAt ?? [50, 80, 110]
  const f = fit(data)

  const W = 720
  const H = 420
  const M = { top: 50, right: 30, bottom: 56, left: 74 }
  const xDom = [30, 130]
  const yDom = [60, 480]

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'House prices against floor area with the fitted line and a Gaussian bell at three sizes')
  const x = d3.scaleLinear(xDom, [M.left, W - M.right])
  const y = d3.scaleLinear(yDom, [H - M.bottom, M.top])

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(6)).attr('font-size', 14).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).ticks(6)).attr('font-size', 14).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 17).text('floor area x (m²)')
  svg.append('text')
    .attr('transform', `translate(18,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 17).text('price y (k€)')

  const caption = svg.append('text').attr('x', W / 2).attr('y', 26).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 19)

  const clip = `M${M.left},${M.top}H${W - M.right}V${H - M.bottom}H${M.left}Z`
  const plot = svg.append('g')
  const cid = `cg-clip-${++instances}`
  svg.append('clipPath').attr('id', cid).append('path').attr('d', clip)
  plot.attr('clip-path', `url(#${cid})`)

  const xs = d3.range(xDom[0], xDom[1] + 0.5, (xDom[1] - xDom[0]) / 200)

  // layer: the fitted line (step 1)
  const lineG = plot.append('path')
    .attr('d', d3.line().x((v) => x(v)).y((v) => y(f.predict(v)))(xs))
    .attr('fill', 'none').attr('stroke', NAVY).attr('stroke-width', 3)

  // layer: bells (step 2) — N(ŷ, σ̂²) drawn sideways at each x
  const bells = plot.append('g')
  const bellW = 11 // m² for the peak of the bell
  for (const bx of bellsAt) {
    const mu = f.predict(bx)
    const ys = d3.range(-3.2, 3.21, 0.1).map((z) => [mu + z * f.sigma, Math.exp(-z * z / 2)])
    const shape = d3.line().x((p) => x(bx + bellW * p[1])).y((p) => y(p[0]))
    bells.append('path').attr('d', shape(ys) + `L${x(bx)},${y(ys[ys.length - 1][0])}L${x(bx)},${y(ys[0][0])}Z`)
      .attr('fill', NAVY).attr('fill-opacity', 0.14).attr('stroke', NAVY).attr('stroke-width', 2)
    bells.append('line').attr('x1', x(bx)).attr('x2', x(bx))
      .attr('y1', y(mu - 3.2 * f.sigma)).attr('y2', y(mu + 3.2 * f.sigma))
      .attr('stroke', NAVY).attr('stroke-width', 1.5)
  }

  // data points
  plot.append('g').selectAll('circle').data(data).join('circle')
    .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 5)
    .attr('fill', TEAL).attr('stroke', '#ffffff').attr('stroke-width', 1)

  function render(step) {
    lineG.attr('opacity', step >= 1 ? 1 : 0)
    bells.attr('opacity', step >= 2 ? 1 : 0)
    caption.text(step >= 2
      ? `p(y | x) = N(ŵ₀ + ŵ₁x, σ̂²), σ̂ = ${Math.round(f.sigma)} k€ at every x`
      : step >= 1
        ? `The fitted line ŷ = ${f.w0.toFixed(0)} + ${f.w1.toFixed(2)}·x`
        : `${data.length} flats, 40–120 m²`)
  }

  render(steps)
  return { setStep: render }
}
