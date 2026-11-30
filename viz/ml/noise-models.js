// Two noise models and the losses they imply (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). Left: the Gaussian and the Laplace density of the
// residual, with the same standard deviation. Right: their negative logs,
// shifted to start at 0 — squared error and absolute error.
//
// params:
//   sd:    common standard deviation in k€ (default 16, the flats' σ̂)
//   range: residual range shown, ± k€ (default 60)
//
// Steps: 0 the Gaussian density · 1 adds the Laplace density · 2 the losses.

const NAVY = '#164374'
const TEAL = '#0083A1'
const GRAY = '#8a8a8a'

export async function mount(el, { d3, params, steps }) {
  const sd = params.sd ?? 16
  const R = params.range ?? 60
  const b = sd / Math.SQRT2 // Laplace scale with variance 2b² = sd²
  const gauss = (e) => Math.exp(-(e * e) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI))
  const lap = (e) => Math.exp(-Math.abs(e) / b) / (2 * b)
  const lossG = (e) => (e * e) / (2 * sd * sd)
  const lossL = (e) => Math.abs(e) / b

  const W = 720
  const H = 360
  const M = { top: 44, bottom: 52 }
  const P1 = { left: 56, right: 340 }
  const P2 = { left: 420, right: 704 }
  const grid = d3.range(-R, R + 0.01, R / 200)

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Gaussian and Laplace densities of the residual and their negative logs: squared and absolute error')

  const x1 = d3.scaleLinear([-R, R], [P1.left, P1.right])
  const y1 = d3.scaleLinear([0, lap(0) * 1.08], [H - M.bottom, M.top])
  const x2 = d3.scaleLinear([-R, R], [P2.left, P2.right])
  const y2 = d3.scaleLinear([0, lossG(R) * 1.02], [H - M.bottom, M.top])

  const panel = (g, x, title) => {
    g.append('g').attr('transform', `translate(0,${H - M.bottom})`)
      .call(d3.axisBottom(x).ticks(5)).attr('font-size', 14).attr('color', NAVY)
    g.append('text').attr('x', (x.range()[0] + x.range()[1]) / 2).attr('y', H - 12)
      .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 16).text('residual ε (k€)')
    g.append('text').attr('x', (x.range()[0] + x.range()[1]) / 2).attr('y', 22)
      .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 19)
      .attr('font-weight', 'bold').text(title)
  }
  panel(svg, x1, 'density of the noise')
  const right = svg.append('g')
  panel(right, x2, 'loss = −log density')

  svg.append('path').attr('d', d3.line().x((e) => x1(e)).y((e) => y1(gauss(e)))(grid))
    .attr('fill', 'none').attr('stroke', NAVY).attr('stroke-width', 4)
  const lPath = svg.append('path').attr('d', d3.line().x((e) => x1(e)).y((e) => y1(lap(e)))(grid))
    .attr('fill', 'none').attr('stroke', TEAL).attr('stroke-width', 4)

  const clip = `nm-clip-${Math.random().toString(36).slice(2, 8)}`
  svg.append('clipPath').attr('id', clip).append('rect')
    .attr('x', P2.left).attr('y', M.top - 6).attr('width', P2.right - P2.left)
    .attr('height', H - M.bottom - M.top + 6)
  const curves = right.append('g').attr('clip-path', `url(#${clip})`)
  curves.append('path').attr('d', d3.line().x((e) => x2(e)).y((e) => y2(lossG(e)))(grid))
    .attr('fill', 'none').attr('stroke', NAVY).attr('stroke-width', 4)
  curves.append('path').attr('d', d3.line().x((e) => x2(e)).y((e) => y2(lossL(e)))(grid))
    .attr('fill', 'none').attr('stroke', TEAL).attr('stroke-width', 4)

  svg.append('text').attr('x', P1.left + 6).attr('y', M.top + 4)
    .attr('fill', NAVY).attr('font-size', 17).attr('font-weight', 'bold').text('Gaussian')
  const lLab = svg.append('text').attr('x', P1.left + 6).attr('y', M.top + 26)
    .attr('fill', TEAL).attr('font-size', 17).attr('font-weight', 'bold').text('Laplace')
  svg.append('text').attr('x', P1.right).attr('y', M.top + 4).attr('text-anchor', 'end')
    .attr('fill', GRAY).attr('font-size', 14).text(`both: sd ${sd} k€`)
  right.append('text').attr('x', x2(0)).attr('y', M.top + 4).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 17).attr('font-weight', 'bold').text('ε² / 2σ²: squared')
  right.append('text').attr('x', x2(0)).attr('y', M.top + 26).attr('text-anchor', 'middle')
    .attr('fill', TEAL).attr('font-size', 17).attr('font-weight', 'bold').text('|ε| / b: absolute')

  function render(i) {
    lPath.attr('opacity', i >= 1 ? 1 : 0)
    lLab.attr('opacity', i >= 1 ? 1 : 0)
    right.attr('opacity', i >= 2 ? 1 : 0)
  }
  const full = steps === 0
  render(full ? 2 : 0)
  return { setStep: (i) => render(full ? 2 : i) }
}
