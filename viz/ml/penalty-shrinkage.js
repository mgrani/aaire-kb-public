// What a penalty does to one weight (docs/PEDAGOGIC_CONCEPT.md, Principle 6
// tier 2). For a single standardised attribute (orthonormal design) the
// penalised estimate is a function of the least-squares weight ŵ:
//
//   ridge (Gaussian prior):  w = ŵ / (1 + λ)                  — every weight shrinks
//   lasso (Laplace prior):   w = sign(ŵ) · max(|ŵ| − λ/2, 0)   — small weights become 0
//
// from minimising (w − ŵ)² + λw² and (w − ŵ)² + λ|w|.
//
// params:
//   lambda: penalty strength (default 1)
//
// Steps: 0 no penalty (the diagonal) · 1 ridge · 2 lasso.

const NAVY = '#164374'
const TEAL = '#0083A1'
const VIOLET = '#7c3aed'
const GRAY = '#8a8a8a'

export async function mount(el, { d3, params, steps }) {
  const lam = params.lambda ?? 1
  const ridge = (w) => w / (1 + lam)
  const lasso = (w) => Math.sign(w) * Math.max(Math.abs(w) - lam / 2, 0)

  const W = 720
  const H = 380
  const M = { top: 30, right: 200, bottom: 56, left: 70 }
  const x = d3.scaleLinear([-3, 3], [M.left, W - M.right])
  const y = d3.scaleLinear([-3, 3], [H - M.bottom, M.top])
  const grid = d3.range(-3, 3.001, 0.01)
  const line = (f) => d3.line().x((w) => x(w)).y((w) => y(f(w)))(grid)

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Penalised weight against the least-squares weight: ridge shrinks every weight, lasso sets small weights to zero')

  svg.append('g').attr('transform', `translate(0,${y(0)})`)
    .call(d3.axisBottom(x).ticks(6)).attr('font-size', 14).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${x(0)},0)`)
    .call(d3.axisLeft(y).ticks(6)).attr('font-size', 14).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 14).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 16).text('least-squares weight ŵ')
  svg.append('text').attr('x', x(0) + 10).attr('y', M.top + 4)
    .attr('fill', NAVY).attr('font-size', 16).text('penalised weight')

  svg.append('path').attr('d', line((w) => w)).attr('fill', 'none')
    .attr('stroke', GRAY).attr('stroke-width', 2.5).attr('stroke-dasharray', '6 5')
  const rPath = svg.append('path').attr('d', line(ridge)).attr('fill', 'none')
    .attr('stroke', NAVY).attr('stroke-width', 4)
  const lPath = svg.append('path').attr('d', line(lasso)).attr('fill', 'none')
    .attr('stroke', TEAL).attr('stroke-width', 4)
  const zero = svg.append('line').attr('x1', x(-lam / 2)).attr('x2', x(lam / 2))
    .attr('y1', y(0)).attr('y2', y(0)).attr('stroke', VIOLET).attr('stroke-width', 7)
    .attr('stroke-opacity', 0.45)

  const lx = W - M.right + 18
  const legend = svg.append('g')
  const item = (row, colour, text, dash) => {
    const g = legend.append('g').attr('transform', `translate(${lx},${M.top + 30 + row * 30})`)
    g.append('line').attr('x1', 0).attr('x2', 30).attr('stroke', colour)
      .attr('stroke-width', dash ? 2.5 : 4).attr('stroke-dasharray', dash ? '6 5' : null)
    g.append('text').attr('x', 38).attr('y', 6).attr('fill', colour).attr('font-size', 16).text(text)
    return g
  }
  item(0, GRAY, 'no penalty', true)
  const rItem = item(1, NAVY, 'ridge: ŵ / (1 + λ)')
  const lItem = item(2, TEAL, 'lasso: soft threshold')
  const zItem = legend.append('text').attr('x', lx).attr('y', M.top + 30 + 3 * 30 + 6)
    .attr('fill', VIOLET).attr('font-size', 16).text(`|ŵ| < ${lam / 2}: exactly 0`)
  svg.append('text').attr('x', M.left).attr('y', H - 14).attr('fill', GRAY)
    .attr('font-size', 14).text(`λ = ${lam} · one standardised attribute`)

  function render(i) {
    rPath.attr('opacity', i >= 1 ? 1 : 0); rItem.attr('opacity', i >= 1 ? 1 : 0)
    lPath.attr('opacity', i >= 2 ? 1 : 0); lItem.attr('opacity', i >= 2 ? 1 : 0)
    zero.attr('opacity', i >= 2 ? 1 : 0); zItem.attr('opacity', i >= 2 ? 1 : 0)
  }
  const full = steps === 0
  render(full ? 2 : 0)
  return { setStep: (i) => render(full ? 2 : i) }
}
