// Least squares on 0/1 labels (the linear probability model), on the fraud
// example (docs/PEDAGOGIC_CONCEPT.md, Principle 6 tier 2). Eight
// transactions, legitimate (y = 0) at 1–4 k€ and fraud (y = 1) at 6–9 k€;
// the line is fitted by least squares and the boundary is where ŷ = 0.5.
//
// Steps: 0 the eight transactions, the line and its boundary (5 k€); the
// line leaves [0, 1], so ŷ is no probability · 1 one more fraud far on the
// correct side (default 30 k€): the line flattens, the boundary moves right
// and the 6 k€ fraud is now classified legitimate.
//
// params:
//   data: [[k€, 0/1], …] (default: the eight transactions)
//   far:  amount of the added fraud in k€ (default 30)

const NAVY = '#164374'
const TEAL = '#0083A1'
const RED = '#dc2626'
const AMBER = '#d97706'
const RULE = '#9aa8b8'

const ROWS = [[1, 0], [2, 0], [3, 0], [4, 0], [6, 1], [7, 1], [8, 1], [9, 1]]

function ols(data) {
  const n = data.length
  const xb = data.reduce((s, d) => s + d[0], 0) / n
  const yb = data.reduce((s, d) => s + d[1], 0) / n
  let sxx = 0, sxy = 0
  for (const [x, y] of data) { sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb) }
  const b = sxy / sxx
  const a = yb - b * xb
  return { a, b, at: (x) => a + b * x, boundary: (0.5 - a) / b }
}

export async function mount(el, { d3, params, steps }) {
  const data = params.data ?? ROWS
  const far = params.far ?? 30
  const f0 = ols(data)
  const f1 = ols([...data, [far, 1]])
  const missed = data.filter(([x, y]) => (f1.at(x) >= 0.5) !== (y === 1))
  const fmt = d3.format('.2f')

  const W = 720
  const H = 400
  const M = { top: 44, right: 20, bottom: 52, left: 70 }
  const xDom = [0, far + 2]
  const x = d3.scaleLinear(xDom, [M.left, W - M.right])
  const y = d3.scaleLinear([-0.6, 1.6], [H - M.bottom, M.top])

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', `Least squares on 0/1 fraud labels: boundary at ${fmt(f0.boundary)} k€; one more fraud at ${far} k€ moves it to ${fmt(f1.boundary)} k€`)

  // outside [0, 1]: no probability
  for (const [lo, hi] of [[1, 1.6], [-0.6, 0]]) {
    svg.append('rect').attr('x', M.left).attr('width', W - M.left - M.right)
      .attr('y', y(hi)).attr('height', y(lo) - y(hi)).attr('fill', RED).attr('opacity', 0.06)
  }
  svg.append('text').attr('x', W - M.right - 6).attr('y', y(1.6) + 18).attr('text-anchor', 'end')
    .attr('fill', RED).attr('font-size', 17).text('ŷ > 1: not a probability')
  svg.append('text').attr('x', W - M.right - 6).attr('y', y(-0.6) - 8).attr('text-anchor', 'end')
    .attr('fill', RED).attr('font-size', 17).text('ŷ < 0: not a probability')
  svg.append('line').attr('x1', M.left).attr('x2', W - M.right).attr('y1', y(0.5)).attr('y2', y(0.5))
    .attr('stroke', RULE).attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4')
  svg.append('text').attr('x', W - M.right - 6).attr('y', y(0.5) - 6).attr('text-anchor', 'end')
    .attr('fill', RULE).attr('font-size', 16).text('ŷ = 0.5')

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(8)).attr('font-size', 17).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).tickValues([0, 0.5, 1])).attr('font-size', 17).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 19).text('amount (k€)')
  svg.append('text').attr('transform', `translate(18,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 19).text('y (fraud = 1)')

  const clipId = `lp-clip-${Math.random().toString(36).slice(2, 8)}`
  svg.append('clipPath').attr('id', clipId).append('rect')
    .attr('x', M.left).attr('y', M.top).attr('width', W - M.left - M.right).attr('height', H - M.top - M.bottom)
  const plot = svg.append('g').attr('clip-path', `url(#${clipId})`)

  const drawFit = (g, f, colour, label, dy) => {
    g.append('line').attr('x1', x(xDom[0])).attr('x2', x(xDom[1]))
      .attr('y1', y(f.at(xDom[0]))).attr('y2', y(f.at(xDom[1])))
      .attr('stroke', colour).attr('stroke-width', 3)
    g.append('line').attr('x1', x(f.boundary)).attr('x2', x(f.boundary))
      .attr('y1', y(-0.6)).attr('y2', y(1.6)).attr('stroke', colour).attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '3 3')
    g.append('text').attr('x', x(f.boundary) + 6).attr('y', y(-0.6) - 8 - dy)
      .attr('fill', colour).attr('font-size', 17).attr('font-weight', 'bold')
      .text(`${label} ${fmt(f.boundary)} k€`)
  }

  const first = plot.append('g')
  drawFit(first, f0, NAVY, 'boundary', 22)
  const second = plot.append('g')
  drawFit(second, f1, AMBER, 'boundary', 0)

  plot.append('g').selectAll('circle').data(data).join('circle')
    .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 5.5)
    .attr('fill', TEAL).attr('stroke', '#ffffff').attr('stroke-width', 1)

  const added = svg.append('g')
  added.append('circle').attr('cx', x(far)).attr('cy', y(1)).attr('r', 6.5)
    .attr('fill', AMBER).attr('stroke', '#ffffff').attr('stroke-width', 1)
  added.append('text').attr('x', x(far) - 10).attr('y', y(1) + 24).attr('text-anchor', 'end')
    .attr('fill', AMBER).attr('font-size', 17).attr('font-weight', 'bold').text(`obvious fraud, ${far} k€`)
  for (const [mx, my] of missed) {
    added.append('circle').attr('cx', x(mx)).attr('cy', y(my)).attr('r', 11)
      .attr('fill', 'none').attr('stroke', RED).attr('stroke-width', 2.5)
    added.append('text').attr('x', x(mx)).attr('y', y(my) - 18).attr('text-anchor', 'middle')
      .attr('fill', RED).attr('font-size', 17).attr('font-weight', 'bold').text('now missed')
  }

  const caption = svg.append('text').attr('x', (M.left + W - M.right) / 2).attr('y', 26)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 20)

  function render(step) {
    first.attr('opacity', step >= 1 ? 0.35 : 1)
    second.attr('opacity', step >= 1 ? 1 : 0)
    added.attr('opacity', step >= 1 ? 1 : 0)
    caption.text(step >= 1
      ? `+ one fraud at ${far} k€: ŷ = ${fmt(f1.a)} + ${d3.format('.3f')(f1.b)}x`
      : `Least squares on 0/1: ŷ = ${fmt(f0.a)} + ${fmt(f0.b)}x`)
  }
  const full = steps === 0
  render(full ? 1 : 0)
  return { setStep: (i) => render(full ? 1 : i) }
}
