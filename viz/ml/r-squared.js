// R² as two sums of squares (docs/PEDAGOGIC_CONCEPT.md, Principle 6 tier 2):
// the five flats twice, on the same axes. Left, the baseline predicts the mean
// ȳ for every flat; each deviation y − ȳ is drawn as a square (violet frame:
// the "out of", TSS). Right, the least-squares line; each residual is a square
// in the red of ml/rss-squares (RSS). R² = 1 − RSS/TSS compares the two areas.
//
// params:
//   data: [[m², k€], …] (default: the five flats of ml/rss-squares)
//
// Steps: 0 the mean and TSS · 1 the line, RSS and R².

const NAVY = '#164374'
const TEAL = '#0083A1'
const RED = '#dc2626'
const VIOLET = '#7c3aed'

const FLATS = [[40, 170], [60, 200], [80, 290], [100, 340], [120, 400]]

export async function mount(el, { d3, params, steps }) {
  const data = params.data ?? FLATS
  const xb = d3.mean(data, (d) => d[0])
  const yb = d3.mean(data, (d) => d[1])
  let sxx = 0, sxy = 0
  for (const [x, y] of data) { sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb) }
  const b = sxy / sxx
  const a = yb - b * xb
  const tss = d3.sum(data, (d) => (d[1] - yb) ** 2)
  const rss = d3.sum(data, (d) => (d[1] - a - b * d[0]) ** 2)
  const fmt = d3.format(',.0f')

  const W = 760
  const H = 330
  const M = { top: 40, bottom: 44, left: 58, gap: 44, right: 12 }
  const PW = (W - M.left - M.right - M.gap) / 2

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'House prices predicted by their mean, deviations drawn as squares (TSS), next to the least-squares line with residuals drawn as squares (RSS)')
  const y = d3.scaleLinear([80, 460], [H - M.bottom, M.top])
  svg.append('text').attr('transform', `translate(16,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 15).text('price (k€)')

  function panel(i, predict, colour, fillOpacity, caption) {
    const x0 = M.left + i * (PW + M.gap)
    const x = d3.scaleLinear([10, 125], [x0, x0 + PW])
    const g = svg.append('g')
    g.append('g').attr('transform', `translate(0,${H - M.bottom})`)
      .call(d3.axisBottom(x).ticks(5)).attr('font-size', 13).attr('color', NAVY)
    g.append('g').attr('transform', `translate(${x0},0)`)
      .call(d3.axisLeft(y).ticks(4)).attr('font-size', 13).attr('color', NAVY)
    g.append('text').attr('x', x0 + PW).attr('y', H - 10).attr('text-anchor', 'end')
      .attr('fill', NAVY).attr('font-size', 14).text('floor area (m²)')

    // a square of side |y − prediction| in pixels, towards the prediction, to the left
    const side = (d) => Math.abs(y(d[1]) - y(predict(d[0])))
    g.append('g').selectAll('rect').data(data).join('rect')
      .attr('x', (d) => x(d[0]) - side(d)).attr('y', (d) => Math.min(y(d[1]), y(predict(d[0]))))
      .attr('width', side).attr('height', side)
      .attr('fill', colour).attr('fill-opacity', fillOpacity)
      .attr('stroke', colour).attr('stroke-width', 1.5)
    g.append('g').selectAll('line').data(data).join('line')
      .attr('x1', (d) => x(d[0])).attr('x2', (d) => x(d[0]))
      .attr('y1', (d) => y(d[1])).attr('y2', (d) => y(predict(d[0])))
      .attr('stroke', colour).attr('stroke-width', 2)
    // the mean as a dashed reference in both panels
    g.append('line').attr('x1', x(10)).attr('x2', x(125)).attr('y1', y(yb)).attr('y2', y(yb))
      .attr('stroke', VIOLET).attr('stroke-width', i === 0 ? 3 : 1.5)
      .attr('stroke-dasharray', i === 0 ? null : '5 4')
    g.append('text').attr('x', x(125) - 4).attr('y', y(yb) + 18).attr('text-anchor', 'end')
      .attr('fill', VIOLET).attr('font-size', 15).text(`ȳ = ${fmt(yb)}`)
    if (i === 1) {
      g.append('line').attr('x1', x(10)).attr('y1', y(predict(10)))
        .attr('x2', x(125)).attr('y2', y(predict(125)))
        .attr('stroke', NAVY).attr('stroke-width', 3)
    }
    g.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 4.5).attr('fill', TEAL)
    g.append('text').attr('x', x0 + 6).attr('y', M.top - 16)
      .attr('fill', colour).attr('font-size', 17).attr('font-weight', 'bold').text(caption)
    return g
  }

  panel(0, () => yb, VIOLET, 0.08, `predict ȳ: TSS = ${fmt(tss)}`)
  const right = panel(1, (v) => a + b * v, RED, 0.18,
    `ŷ = ${fmt(a)} + ${d3.format('.3~f')(b)}x: RSS = ${fmt(rss)}`)

  function setStep(i) { right.attr('opacity', i >= 1 ? 1 : 0) }
  const full = steps === 0
  setStep(full ? 1 : 0)
  return { setStep: (i) => setStep(full ? 1 : i) }
}
