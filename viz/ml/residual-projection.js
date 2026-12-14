// Orthogonal residuals as geometry: the centred floor areas x − x̄ and the
// centred prices y − ȳ of the five flats are vectors in ℝ⁵; they span a plane,
// and the figure draws that plane exactly (equal scale on both axes). Every
// line through the point of means predicts w₁(x − x̄), a point on the span of
// x − x̄; the residual is the arrow from there to y − ȳ, and its squared length
// is RSS(b). It is shortest, and perpendicular to x − x̄, at the least-squares
// slope.
//
// params:
//   start: slope of the first candidate in k€/m² (default 2)
//   data:  [[m², k€], …] (default: the five flats of ml/rss-squares)
//
// Steps: 0 the two vectors and the span of x − x̄ · 1 a candidate w₁(x − x̄)
// and its residual · 2 the least-squares slope, the right angle and
// Pythagoras. A slider moves b along the span.

import { addControls } from '../core/controls.js'

const NAVY = '#164374'
const TEAL = '#0083A1'
const RED = '#dc2626'
const RULE = '#9aa8b8'

const FLATS = [[40, 170], [60, 200], [80, 290], [100, 340], [120, 400]]

export async function mount(el, { d3, params, steps, isPrint }) {
  const data = params.data ?? FLATS
  const start = params.start ?? 2
  const xb = d3.mean(data, (d) => d[0])
  const yb = d3.mean(data, (d) => d[1])
  let sxx = 0, sxy = 0, syy = 0
  for (const [x, y] of data) {
    sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb); syy += (y - yb) ** 2
  }
  const best = sxy / sxx
  // orthonormal basis of the plane: e1 along x − x̄, e2 the rest of y − ȳ
  const lx = Math.sqrt(sxx)
  const Y = [sxy / lx, Math.sqrt(Math.max(syy - (sxy * sxy) / sxx, 0))] // y − ȳ
  const rssAt = (b) => syy - 2 * b * sxy + b * b * sxx

  const W = 760
  const H = 180
  const M = { left: 30, right: 30, top: 62, bottom: 30 }
  const u0 = -8
  const u1 = Math.max(Y[0], 4 * lx) * 1.06
  const k = (W - M.left - M.right) / (u1 - u0) // px per unit, both axes
  const X = (u) => M.left + (u - u0) * k
  const Yp = (v) => H - M.bottom - v * k

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'The centred price vector, its projection onto the centred floor-area vector, and the residual at right angles')
  const id = Math.random().toString(36).slice(2, 8)
  const defs = svg.append('defs')
  for (const [name, col] of [['n', NAVY], ['t', TEAL], ['r', RED]]) {
    defs.append('marker').attr('id', `rp-${name}-${id}`).attr('viewBox', '0 0 10 10')
      .attr('refX', 9).attr('refY', 5).attr('markerWidth', 7).attr('markerHeight', 7)
      .attr('orient', 'auto-start-reverse')
      .append('path').attr('d', 'M0,0 L10,5 L0,10 z').attr('fill', col)
  }
  const arrow = (g, col, name) => g.append('line').attr('stroke', col).attr('stroke-width', 3)
    .attr('marker-end', `url(#rp-${name}-${id})`)

  // span of x − x̄: all predictions w₁(x − x̄) of lines through the point of means
  svg.append('line').attr('x1', X(u0)).attr('x2', X(u1)).attr('y1', Yp(0)).attr('y2', Yp(0))
    .attr('stroke', RULE).attr('stroke-width', 1.5).attr('stroke-dasharray', '6 4')
  svg.append('text').attr('x', X(u1)).attr('y', Yp(0) + 22).attr('text-anchor', 'end')
    .attr('fill', RULE).attr('font-size', 14).text('all w₁(x − x̄)')

  const xa = arrow(svg, TEAL, 't').attr('x1', X(0)).attr('y1', Yp(0)).attr('x2', X(lx)).attr('y2', Yp(0))
  svg.append('text').attr('x', X(lx / 2)).attr('y', Yp(0) + 22).attr('text-anchor', 'middle')
    .attr('fill', TEAL).attr('font-size', 15).attr('font-weight', 'bold').text('x − x̄')
  arrow(svg, NAVY, 'n').attr('x1', X(0)).attr('y1', Yp(0)).attr('x2', X(Y[0])).attr('y2', Yp(Y[1]))
  svg.append('text').attr('x', X(Y[0] * 0.55)).attr('y', Yp(Y[1] * 0.55) - 10).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 15).attr('font-weight', 'bold').text('y − ȳ')
  svg.append('circle').attr('cx', X(0)).attr('cy', Yp(0)).attr('r', 3.5).attr('fill', NAVY)
  xa.raise()

  const cand = svg.append('g')
  const fit = arrow(cand, NAVY, 'n').attr('stroke-opacity', 0.35)
  const res = arrow(cand, RED, 'r')
  const corner = cand.append('path').attr('fill', 'none').attr('stroke', RED).attr('stroke-width', 1.5)
  const fitLabel = cand.append('text').attr('font-size', 14).attr('fill', NAVY).attr('text-anchor', 'middle')
  const resLabel = cand.append('text').attr('font-size', 14).attr('fill', RED)

  const caption = svg.append('text').attr('x', M.left).attr('y', 24)
    .attr('fill', NAVY).attr('font-size', 17).attr('font-weight', 'bold')
  const caption2 = svg.append('text').attr('x', M.left).attr('y', 46)
    .attr('fill', NAVY).attr('font-size', 15)

  const fmt = d3.format(',.0f')
  let shown = 0
  function draw(b) {
    cand.attr('opacity', shown >= 1 ? 1 : 0)
    const p = b * lx
    fit.attr('x1', X(0)).attr('y1', Yp(0)).attr('x2', X(p)).attr('y2', Yp(0))
    res.attr('x1', X(p)).attr('y1', Yp(0)).attr('x2', X(Y[0])).attr('y2', Yp(Y[1]))
    fitLabel.attr('x', X(p)).attr('y', Yp(0) + 22).text(`${b.toFixed(2)}·(x − x̄)`)
    resLabel.attr('x', X((p + Y[0]) / 2) + 8).attr('y', Yp(Y[1] / 2) + 5)
      .attr('text-anchor', p > Y[0] ? 'start' : 'end')
      .attr('dx', p > Y[0] ? 4 : -14).text('r')
    const perp = Math.abs(b - best) < 0.006
    const s = 10
    corner.attr('opacity', perp ? 1 : 0)
      .attr('d', `M${X(p) - s},${Yp(0)} L${X(p) - s},${Yp(0) - s} L${X(p)},${Yp(0) - s}`)
    if (shown === 0) {
      caption.text('Centred floor areas and prices: two vectors in ℝ⁵, drawn in the plane they span')
      caption2.text('')
      return
    }
    const rss = rssAt(b)
    caption.text(`w₁ = ${b.toFixed(2)} k€/m² · ‖r‖² = RSS = ${fmt(rss)}` + (perp ? ' · r ⟂ x − x̄' : ''))
    caption2.text(perp
      ? `‖y − ȳ‖² = ‖ŷ − ȳ‖² + ‖r‖²: ${fmt(syy)} = ${fmt(syy - rss)} + ${fmt(rss)}`
      : 'r = (y − ȳ) − b·(x − x̄) is not at right angles to x − x̄')
  }

  const c = addControls(el, { isPrint }, [
    { id: 'slope', label: 'slope w₁', type: 'range', min: 1.5, max: 4, step: 0.01, value: start,
      format: (v) => `${Number(v).toFixed(2)} k€/m²` },
  ], (_, v) => { shown = Math.max(shown, 1); draw(v.slope) })

  function setStep(i) {
    shown = i
    const b = i >= 2 ? best : start
    c.set('slope', Number(b.toFixed(2)))
    draw(b)
  }
  const full = steps === 0
  setStep(full ? 2 : 0)
  return { setStep: (i) => setStep(full ? 2 : i) }
}
