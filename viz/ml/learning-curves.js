// Learning curves of naive Bayes and logistic regression on the same
// simulated fraud data (docs/PEDAGOGIC_CONCEPT.md, Principle 6 tier 2).
//
// The numbers are a simulation, fixed here so the slide can quote them
// (script: docs/reviews/, not published). Setup: 30% fraud; six yes/no
// flags with P(flag | fraud) = 0.6, 0.7, 0.5, 0.4, 0.3 and
// P(flag | honest) = 0.1, 0.05, 0.2, 0.3, 0.25 for the first five; the
// foreign-IP flag copies the new-device flag in 80% of transactions
// (account take-over) and a sixth flag is the device flag logged by a second
// system (agrees 90%). Naive Bayes with +1 smoothing; logistic regression with
// a weak Gaussian prior (scikit-learn C = 10). 300 training sets per size,
// test error on 200,000 fresh transactions.
//
// params: none required
// Steps: 0 naive Bayes · 1 logistic regression · 2 where the curves cross.

const NAVY = '#164374'
const TEAL = '#0083A1'
const GRAY = '#8a8a8a'

const N = [10, 20, 40, 80, 160, 320, 640, 1280, 2560]
const NB = [20.87, 19.31, 18.55, 18.32, 18.26, 18.24, 18.20, 18.17, 18.14]
const LR = [26.12, 22.60, 20.79, 19.38, 18.56, 18.03, 17.77, 17.68, 17.66]

export async function mount(el, { d3, steps }) {
  const W = 720
  const H = 340
  const M = { top: 36, right: 30, bottom: 58, left: 74 }
  const x = d3.scaleLog([8, 3200], [M.left, W - M.right])
  const y = d3.scaleLinear([16, 27], [H - M.bottom, M.top])

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Test error against training-set size: naive Bayes lower up to about 240 transactions, logistic regression lower afterwards')

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).tickValues(N).tickFormat(d3.format(','))).attr('font-size', 16).attr('color', NAVY)
  svg.append('g').attr('transform', `translate(${M.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${v}%`)).attr('font-size', 16).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 14).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 18).text('labelled transactions for training (log scale)')
  svg.append('text').attr('transform', `translate(20,${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 18).text('test error')

  // crossing point (linear interpolation in log n)
  let cross = null
  for (let i = 1; i < N.length; i++) {
    const d0 = NB[i - 1] - LR[i - 1], d1 = NB[i] - LR[i]
    if (d0 < 0 && d1 >= 0) {
      const t = -d0 / (d1 - d0)
      cross = Math.exp(Math.log(N[i - 1]) + t * (Math.log(N[i]) - Math.log(N[i - 1])))
    }
  }

  const region = svg.append('g')
  if (cross) {
    region.append('line').attr('x1', x(cross)).attr('x2', x(cross)).attr('y1', y(16)).attr('y2', y(27))
      .attr('stroke', GRAY).attr('stroke-dasharray', '5 4').attr('stroke-width', 2)
    region.append('text').attr('x', x(cross) - 10).attr('y', y(26.3)).attr('text-anchor', 'end')
      .attr('fill', TEAL).attr('font-size', 19).attr('font-weight', 'bold').text('naive Bayes better')
    region.append('text').attr('x', x(cross) + 10).attr('y', y(26.3))
      .attr('fill', NAVY).attr('font-size', 19).attr('font-weight', 'bold').text('logistic regression better')
    region.append('text').attr('x', x(cross) + 8).attr('y', y(24.5))
      .attr('fill', GRAY).attr('font-size', 17).text(`≈ ${Math.round(cross / 10) * 10}`)
  }

  const series = (vals, colour, name, dy) => {
    const g = svg.append('g')
    g.append('path').attr('d', d3.line().x((_, i) => x(N[i])).y((v) => y(v))(vals))
      .attr('fill', 'none').attr('stroke', colour).attr('stroke-width', 4)
    g.selectAll('circle').data(vals).join('circle')
      .attr('cx', (_, i) => x(N[i])).attr('cy', (v) => y(v)).attr('r', 5).attr('fill', colour)
    g.append('text').attr('x', x(N[N.length - 1]) - 4).attr('y', y(vals[vals.length - 1]) + dy)
      .attr('text-anchor', 'end').attr('fill', colour).attr('font-size', 19).attr('font-weight', 'bold')
      .text(`${name} ${vals[vals.length - 1].toFixed(1)}%`)
    return g
  }
  const nb = series(NB, TEAL, 'naive Bayes', -12)
  const lr = series(LR, NAVY, 'logistic regression', 24)

  function render(i) {
    nb.attr('opacity', 1)
    lr.attr('opacity', i >= 1 ? 1 : 0)
    region.attr('opacity', i >= 2 ? 1 : 0)
  }
  const full = steps === 0
  render(full ? 2 : 0)
  return { setStep: (i) => render(full ? 2 : i) }
}
