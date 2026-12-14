// "When the peak runs away": logistic regression by gradient ascent on the
// nine transactions of ml/linear-probability (legitimate at 1–4 k€, fraud at
// 6–9 and 30 k€), which are linearly separable (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). Four held-out transactions near the boundary show
// what the hardening costs: the training loss falls towards 0 while the
// held-out loss rises — overfitting of the probabilities, not of the
// boundary. The slope grows without bound and the scores harden to 0 and 1.
// The last step adds a Gaussian prior on the slope (MAP), which stops at a
// finite peak with the lowest held-out loss.
//
// params:
//   data:        [[x, y], …] with y ∈ {0, 1}  (default: the nine transactions, separable)
//   test:        held-out [[x, y], …] drawn in amber, scored in the table
//                (default [[2.5, 0], [4.5, 1], [5.5, 0], [7.5, 1]]; [] to hide)
//   xDomain:     [min, max] of the x axis (default [0, 31])
//   checkpoints: gradient steps after which a curve is drawn (default [100, 1000, 10000, 100000])
//   eta:         step size on the summed gradient (default 0.02)
//   tau2:        prior variance of the slope for the MAP step (default 1)
//   xLabel:      axis label (default 'amount (k€)')
//
// Steps: 0 data · 1…k the MLE curve after each checkpoint (earlier curves stay,
// faded) · k+1 the MAP curve. Computed here, deterministically.

const NAVY = '#164374'
const TEAL = '#0083A1'
const GREEN = '#16803c'
const GRAY = '#9aa5b1'
const AMBER = '#d97706'

const DATA = [[1, 0], [2, 0], [3, 0], [4, 0], [6, 1], [7, 1], [8, 1], [9, 1], [30, 1]]
const TEST = [[2.5, 0], [4.5, 1], [5.5, 0], [7.5, 1]]

// mean cross-entropy per row, −(1/n) Σ ln P(yᵢ | xᵢ)
function loss(data, w0, w1) {
  if (!data.length) return NaN
  let s = 0
  for (const [x, y] of data) {
    const h = sig(w0 + w1 * x)
    s -= Math.log(Math.max(1e-300, y ? h : 1 - h))
  }
  return s / data.length
}

const sig = (z) => 1 / (1 + Math.exp(-z))

function ascend(data, eta, T, tau2, record) {
  let w0 = 0, w1 = 0
  const out = []
  for (let t = 1; t <= T; t++) {
    let g0 = 0, g1 = 0
    for (const [x, y] of data) {
      const e = y - sig(w0 + w1 * x) // error × feature, as in LMS
      g0 += e
      g1 += e * x
    }
    if (tau2) g1 -= w1 / tau2
    w0 += eta * g0
    w1 += eta * g1
    if (record.includes(t)) out.push({ t, w0, w1 })
  }
  return out
}

export async function mount(el, { d3, params, steps }) {
  const data = params.data ?? DATA
  const test = params.test ?? TEST
  const xDom = params.xDomain ?? [0, 31]
  const checkpoints = params.checkpoints ?? [100, 1000, 10000, 100000]
  const eta = params.eta ?? 0.02
  const tau2 = params.tau2 ?? 1
  const mle = ascend(data, eta, Math.max(...checkpoints), 0, checkpoints)
  const map = ascend(data, eta, 5000, tau2, [5000])[0]

  const W = 760
  const H = 380
  const M = { top: 46, right: 270, bottom: 52, left: 60 }
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Logistic regression on separable data: the fitted curve steepens without bound; a prior stops it')
  const x = d3.scaleLinear(xDom, [M.left, W - M.right])
  const y = d3.scaleLinear([0, 1], [H - M.bottom, M.top])

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(5)).attr('font-size', 14).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).ticks(5)).attr('font-size', 14).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 17).text(params.xLabel ?? 'amount (k€)')
  svg.append('text').attr('transform', `translate(16,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 17).text('score h(x)')
  const caption = svg.append('text').attr('x', (M.left + W - M.right) / 2).attr('y', 26)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 18)

  const xs = d3.range(xDom[0], xDom[1] + 1e-9, (xDom[1] - xDom[0]) / 500)
  const curve = (w0, w1) => d3.line().x((v) => x(v)).y((v) => y(sig(w0 + w1 * v)))(xs)
  const curves = mle.map((c) => svg.append('path').attr('d', curve(c.w0, c.w1))
    .attr('fill', 'none').attr('stroke-width', 3))
  const mapCurve = svg.append('path').attr('d', curve(map.w0, map.w1))
    .attr('fill', 'none').attr('stroke', GREEN).attr('stroke-width', 4)

  svg.append('g').selectAll('circle').data(data).join('circle')
    .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 7)
    .attr('fill', (d) => (d[1] ? TEAL : '#ffffff')).attr('stroke', TEAL).attr('stroke-width', 2.5)
  svg.append('g').selectAll('rect').data(test).join('rect')
    .attr('x', (d) => x(d[0]) - 6).attr('y', (d) => y(d[1]) - 6).attr('width', 12).attr('height', 12)
    .attr('transform', (d) => `rotate(45 ${x(d[0])} ${y(d[1])})`)
    .attr('fill', (d) => (d[1] ? AMBER : '#ffffff')).attr('stroke', AMBER).attr('stroke-width', 2.5)
  // labels on the right, under the fraud row and over the legitimate row
  const right = x(xDom[1]) - 8
  svg.append('text').attr('x', right).attr('y', y(1) + 32).attr('text-anchor', 'end').attr('fill', TEAL)
    .attr('font-size', 17).attr('font-weight', 'bold').text('● fraud (y = 1)')
  svg.append('text').attr('x', right).attr('y', y(0) - 16).attr('text-anchor', 'end')
    .attr('fill', TEAL).attr('font-size', 17).attr('font-weight', 'bold').text('○ legitimate (y = 0)')
  if (test.length) {
    svg.append('text').attr('x', right).attr('y', y(0.5)).attr('text-anchor', 'end')
      .attr('fill', AMBER).attr('font-size', 17).attr('font-weight', 'bold').text('◆ held out')
  }

  // the run, as a table on the right
  const tx = W - M.right + 30
  const table = svg.append('g').attr('font-size', 18)
  table.append('text').attr('x', tx).attr('y', M.top + 6).attr('fill', NAVY).attr('font-weight', 'bold')
    .text('steps')
  const head = [['slope', 74], ['train', 128], ['test', 192]]
  for (const [label, dx] of head) {
    table.append('text').attr('x', tx + dx).attr('y', M.top + 6).attr('font-weight', 'bold')
      .attr('fill', label === 'test' ? AMBER : NAVY).text(label)
  }
  const cells = (g, c, ry) => {
    g.append('text').attr('x', tx + 74).attr('y', ry).text(c.w1.toFixed(1))
    g.append('text').attr('x', tx + 128).attr('y', ry).text(loss(data, c.w0, c.w1).toFixed(2))
    if (test.length) {
      g.append('text').attr('x', tx + 192).attr('y', ry).attr('fill', AMBER)
        .text(loss(test, c.w0, c.w1).toFixed(2))
    }
  }
  const rows = mle.map((c, i) => {
    const g = table.append('g').attr('fill', NAVY)
    const ry = M.top + 38 + i * 32
    g.append('text').attr('x', tx).attr('y', ry).text(c.t.toLocaleString('en'))
    cells(g, c, ry)
    return g
  })
  const mapRow = table.append('g').attr('fill', GREEN).attr('font-weight', 'bold')
  const my = M.top + 38 + mle.length * 32 + 14
  mapRow.append('text').attr('x', tx).attr('y', my).text('MAP')
  cells(mapRow, map, my)
  mapRow.append('text').attr('x', tx).attr('y', my + 28).attr('font-weight', 'normal').attr('font-size', 16)
    .text(`prior on the slope: N(0, ${tau2})`)
  mapRow.append('text').attr('x', tx).attr('y', my + 50).attr('font-weight', 'normal').attr('font-size', 16)
    .text('stays, however long it runs')
  table.append('text').attr('x', tx).attr('y', my + 84).attr('fill', NAVY).attr('font-size', 14)
    .text('mean cross-entropy per row')

  function render(step) {
    const k = mle.length
    curves.forEach((c, i) => {
      const shown = i < step
      const latest = i === Math.min(step, k) - 1 && step <= k
      c.attr('opacity', shown ? 1 : 0).attr('stroke', latest ? NAVY : GRAY)
        .attr('stroke-width', latest ? 4 : 2)
    })
    rows.forEach((r, i) => r.attr('opacity', i < step ? 1 : 0))
    mapCurve.attr('opacity', step > k ? 1 : 0)
    mapRow.attr('opacity', step > k ? 1 : 0)
    caption.text(step === 0
      ? 'Every fraud scores above every legitimate case'
      : step <= k
        ? 'Steeper at every step: train loss → 0, test loss grows'
        : 'With a prior (MAP): a finite peak, lowest test loss')
  }

  render(steps)
  return { setStep: render }
}
