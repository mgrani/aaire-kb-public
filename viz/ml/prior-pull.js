// How strongly a Gaussian prior pulls one slope (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). For one centred attribute the MAP slope is
//
//   ŵ₁,MAP = S_xy / (S_xx + λ) = ŵ₁,LS · S_xx / (S_xx + λ),   λ = σ²/τ²,
//
// so the share of the least-squares slope that is kept depends only on how
// S_xx compares with λ. S_xx grows with the rows (here by 1 per row, a
// standardised attribute), λ does not: the curve reaches ½ at n = λ.
//
// params:
//   lambda: λ of the first curve (default 5); the narrower prior has 4λ
//           (τ halved), the noisier data 16λ (σ doubled as well)
//
// Steps: 0 least squares only · 1 a prior · 2 narrower prior · 3 noisier data
// · 4 more data: every curve approaches least squares.

const NAVY = '#164374'
const TEAL = '#0083A1'
const VIOLET = '#7c3aed'
const RED = '#dc2626'
const GRAY = '#9aa5b1'

export async function mount(el, { d3, params, steps }) {
  const lam0 = params.lambda ?? 5
  const curves = [
    { lam: lam0, label: 'prior τ', colour: TEAL },
    { lam: 4 * lam0, label: 'narrower: τ/2', colour: RED },
    { lam: 16 * lam0, label: 'noisier too: 2σ', colour: VIOLET },
  ]

  const W = 720
  const H = 420
  const M = { top: 40, right: 30, bottom: 60, left: 70 }
  const x = d3.scaleLog([1, 1000], [M.left, W - M.right])
  const y = d3.scaleLinear([0, 1.08], [H - M.bottom, M.top])
  const grid = d3.range(0, 3.0001, 0.01).map((e) => 10 ** e)
  const share = (n, lam) => n / (n + lam)

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Share of the least-squares slope kept by the MAP slope against the number of rows, for three values of lambda: a larger lambda pulls harder, more rows pull every curve towards least squares')

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).tickValues([1, 10, 100, 1000]).tickFormat(d3.format(',')))
    .attr('font-size', 16).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).tickValues([0, 0.5, 1]).tickFormat((v) => (v === 0 ? '0' : v === 1 ? 'ŵ₁,LS' : '½')))
    .attr('font-size', 16).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 14).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 18).text('rows n (S_xx grows with n)')
  svg.append('text').attr('transform', `translate(20,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 18).text('ŵ₁,MAP')

  svg.append('text').attr('x', x(110)).attr('y', y(0.36) - 30).attr('fill', NAVY).attr('font-size', 15)
    .text('dots: n = λ, where S_xx = λ')
  // least squares: the slope without a prior
  svg.append('line').attr('x1', x(1)).attr('x2', x(1000)).attr('y1', y(1)).attr('y2', y(1))
    .attr('stroke', NAVY).attr('stroke-width', 2.5).attr('stroke-dasharray', '6 4')
  svg.append('text').attr('x', x(1) + 8).attr('y', y(1) - 8).attr('fill', NAVY).attr('font-size', 16)
    .text('least squares (λ = 0)')

  const paths = curves.map((c, i) => {
    const g = svg.append('g')
    g.append('path').attr('d', d3.line().x((n) => x(n)).y((n) => y(share(n, c.lam)))(grid))
      .attr('fill', 'none').attr('stroke', c.colour).attr('stroke-width', 3.5)
    // the half-way point n = λ: S_xx equals λ
    g.append('circle').attr('cx', x(c.lam)).attr('cy', y(0.5)).attr('r', 5).attr('fill', c.colour)
    // legend in the empty lower right
    const ly = y(0.36) + 30 * i
    g.append('line').attr('x1', x(110)).attr('x2', x(170)).attr('y1', ly - 5).attr('y2', ly - 5)
      .attr('stroke', c.colour).attr('stroke-width', 3.5)
    g.append('text').attr('x', x(190)).attr('y', ly).attr('fill', c.colour)
      .attr('font-size', 16).attr('font-weight', 'bold').text(`${c.label}, λ = ${c.lam}`)
    return g
  })

  const more = svg.append('g')
  more.append('rect').attr('x', x(250)).attr('y', y(1.06)).attr('width', x(1000) - x(250))
    .attr('height', y(0.6) - y(1.06)).attr('fill', GRAY).attr('opacity', 0.15)
  more.append('text').attr('x', x(1000) - 6).attr('y', y(0.66)).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 15).attr('font-weight', 'bold').text('S_xx ≫ λ: data win')

  const caption = svg.append('text').attr('x', (M.left + W - M.right) / 2).attr('y', 24)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 19)
  const captions = [
    'Without a prior: the least-squares slope',
    'A prior: ŵ₁,MAP = ŵ₁,LS · S_xx / (S_xx + λ)',
    'Narrower prior: λ × 4, pulled harder',
    'Noisier data as well: λ × 16',
    'More rows: S_xx grows, λ does not',
  ]

  function render(step) {
    paths.forEach((p, i) => p.attr('opacity', i < step ? 1 : 0))
    more.attr('opacity', step >= 4 ? 1 : 0)
    caption.text(captions[Math.min(step, 4)])
  }
  render(steps)
  return { setStep: render }
}
