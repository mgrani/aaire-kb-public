// The residual sum of squares made literal (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tiers 2–3): the five flats, a line through their point of means,
// each residual drawn as a vertical segment and then as a square whose area is
// the squared residual. An inset plots RSS against the slope — a parabola —
// with the current line as a dot, so "minimise RSS" becomes "find the bottom".
//
// params:
//   start: slope of the first candidate line in k€/m² (default 2)
//   data:  [[m², k€], …] (default: the five flats of ml/conditional-gaussian)
//
// Steps: 0 data, candidate line and residuals · 1 the squares and their sum ·
// 2 the least-squares line (slope 3, RSS 600). A slider turns the line
// about the point of means; every line through that point has its RSS on the
// parabola, and the least-squares line passes through it, so the slider finds
// the true minimum.

import { addControls } from '../core/controls.js'

const NAVY = '#164374'
const TEAL = '#0083A1'
const RED = '#dc2626'
const RULE = '#dde3ea'

const FLATS = [[40, 170], [60, 200], [80, 290], [100, 340], [120, 400]]

export async function mount(el, { d3, params, steps, isPrint }) {
  const data = params.data ?? FLATS
  const start = params.start ?? 2
  const n = data.length
  const xb = d3.mean(data, (d) => d[0])
  const yb = d3.mean(data, (d) => d[1])
  let sxx = 0, sxy = 0, syy = 0
  for (const [x, y] of data) {
    sxx += (x - xb) ** 2; sxy += (x - xb) * (y - yb); syy += (y - yb) ** 2
  }
  const best = sxy / sxx
  const rssAt = (b) => syy - 2 * b * sxy + b * b * sxx // line through the means

  const W = 720
  const H = 400
  const M = { top: 40, right: 250, bottom: 52, left: 64 }
  const I = { left: W - M.right + 60, right: W - 16, top: 90, bottom: 300 } // inset

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'House prices with a line, the residuals drawn as squares, and the residual sum of squares as a function of the slope')
  const x = d3.scaleLinear([35, 125], [M.left, W - M.right])
  const y = d3.scaleLinear([80, 460], [H - M.bottom, M.top])

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(5)).attr('font-size', 14).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).ticks(5)).attr('font-size', 14).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 16).text('floor area (m²)')
  svg.append('text').attr('transform', `translate(18,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 16).text('price (k€)')

  const clipId = `rss-clip-${Math.random().toString(36).slice(2, 8)}`
  svg.append('clipPath').attr('id', clipId).append('rect')
    .attr('x', M.left).attr('y', M.top).attr('width', W - M.right - M.left).attr('height', H - M.bottom - M.top)
  const plot = svg.append('g').attr('clip-path', `url(#${clipId})`)

  const squares = plot.append('g')
  const segs = plot.append('g')
  const line = plot.append('line').attr('stroke', NAVY).attr('stroke-width', 3)
  plot.append('g').selectAll('circle').data(data).join('circle')
    .attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 4.5).attr('fill', TEAL)
  svg.append('circle').attr('cx', x(xb)).attr('cy', y(yb)).attr('r', 5)
    .attr('fill', 'white').attr('stroke', NAVY).attr('stroke-width', 2)

  const caption = svg.append('text').attr('x', M.left + 8).attr('y', M.top + 4)
    .attr('fill', NAVY).attr('font-size', 18).attr('font-weight', 'bold')

  // inset: RSS(slope) for lines through the point of means
  const bx = d3.scaleLinear([1, 5], [I.left, I.right])
  const by = d3.scaleLinear([0, Math.max(rssAt(1), rssAt(5)) * 1.02], [I.bottom, I.top])
  svg.append('g').attr('transform', `translate(0,${I.bottom})`)
    .call(d3.axisBottom(bx).ticks(4)).attr('font-size', 12).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${I.left},0)`)
    .call(d3.axisLeft(by).ticks(4).tickFormat(d3.format('~s'))).attr('font-size', 12).attr('color', NAVY)
  svg.append('text').attr('x', (I.left + I.right) / 2).attr('y', I.bottom + 36).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 14).text('slope (k€/m²)')
  svg.append('text').attr('x', I.left - 4).attr('y', I.top - 14).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 14).text('RSS')
  const grid = d3.range(1, 5.001, 0.05)
  svg.append('path').attr('d', d3.line().x((b) => bx(b)).y((b) => by(rssAt(b)))(grid))
    .attr('fill', 'none').attr('stroke', RULE).attr('stroke-width', 3)
  const inset = svg.append('g')
  const dot = inset.append('circle').attr('r', 6).attr('fill', RED)
  const drop = inset.append('line').attr('stroke', RED).attr('stroke-dasharray', '4 3')
  const insetLabel = inset.append('text').attr('font-size', 14).attr('fill', RED).attr('text-anchor', 'middle')

  let showSquares = false
  function draw(b) {
    const a = yb - b * xb
    const f = (v) => a + b * v
    line.attr('x1', x(35)).attr('y1', y(f(35))).attr('x2', x(125)).attr('y2', y(f(125)))
    segs.selectAll('line').data(data).join('line')
      .attr('x1', (d) => x(d[0])).attr('x2', (d) => x(d[0]))
      .attr('y1', (d) => y(d[1])).attr('y2', (d) => y(f(d[0])))
      .attr('stroke', RED).attr('stroke-width', 2)
    // a square of side |residual| in pixels, drawn towards the line, to the left
    squares.selectAll('rect').data(showSquares ? data : []).join('rect')
      .attr('x', (d) => x(d[0]) - Math.abs(y(d[1]) - y(f(d[0]))))
      .attr('y', (d) => Math.min(y(d[1]), y(f(d[0]))))
      .attr('width', (d) => Math.abs(y(d[1]) - y(f(d[0]))))
      .attr('height', (d) => Math.abs(y(d[1]) - y(f(d[0]))))
      .attr('fill', RED).attr('fill-opacity', 0.18).attr('stroke', RED).attr('stroke-opacity', 0.5)
    const rss = rssAt(b)
    caption.text(`ŷ = ${a.toFixed(0)} + ${b.toFixed(2)}·x` + (showSquares ? ` · RSS = ${d3.format(',.0f')(rss)}` : ''))
    inset.attr('opacity', showSquares ? 1 : 0)
    dot.attr('cx', bx(b)).attr('cy', by(rss))
    drop.attr('x1', bx(b)).attr('x2', bx(b)).attr('y1', by(rss)).attr('y2', I.bottom)
    insetLabel.attr('x', bx(b)).attr('y', by(rss) - 12).text(d3.format(',.0f')(rss))
  }

  const c = addControls(el, { isPrint }, [
    { id: 'slope', label: 'slope', type: 'range', min: 1, max: 5, step: 0.01, value: start,
      format: (v) => `${Number(v).toFixed(2)} k€/m²` },
  ], (id, v) => { showSquares = true; draw(v.slope) })

  function setStep(i) {
    showSquares = i >= 1
    const b = i >= 2 ? best : start
    c.set('slope', Number(b.toFixed(2)))
    draw(b)
  }
  const full = steps === 0
  setStep(full ? 2 : 0)
  return { setStep: (i) => setStep(full ? 2 : i) }
}
