// MLE against MAP on one Beta–Bernoulli model (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). Per step one dataset: the prior (grey, dashed), the
// likelihood normalised to a density (teal, its peak is the MLE) and the
// posterior (navy, its peak is the MAP estimate). As the data grow, the
// likelihood takes over the posterior and the two peaks meet.
//
// params:
//   prior:    [a, b]            — Beta prior (default [10, 10]), a, b ≥ 1
//   datasets: [[h, n], …]       — yeses h of n, one per step
//                                 (default [[3, 10], [30, 100], [300, 1000]])
//   xLabel:   axis label (default 'θ')
//   noun:     what n counts, for the caption (default 'users')
//
// Steps: step i shows dataset i. Each step has its own height scale (the
// curves sharpen with n), stated in the axis label. The caption gives both
// estimates and the prior's weight (a + b − 2)/(n + a + b − 2) in the MAP,
// which is a weighted average of the prior's mode and h/n.

const NAVY = '#164374'
const TEAL = '#0083A1'
const GRAY = '#8a8a8a'

// Beta(a, b) density on a grid, normalised numerically in log space so that
// the large exponents of many observations do not overflow.
function betaGrid(a, b, n = 1000) {
  const logs = []
  for (let i = 0; i <= n; i++) {
    const x = i / n
    const la = a === 1 ? 0 : (a - 1) * Math.log(x)
    const lb = b === 1 ? 0 : (b - 1) * Math.log(1 - x)
    logs.push([x, la + lb])
  }
  const m = Math.max(...logs.map((p) => (Number.isFinite(p[1]) ? p[1] : -Infinity)))
  const pts = logs.map(([x, l]) => [x, Number.isFinite(l) ? Math.exp(l - m) : 0])
  let area = 0
  for (let i = 1; i <= n; i++) area += ((pts[i][1] + pts[i - 1][1]) / 2) / n
  return pts.map(([x, y]) => [x, y / area])
}

const fmt = (v) => v.toFixed(2)

export async function mount(el, { d3, params, steps }) {
  const [a, b] = params.prior ?? [10, 10]
  const datasets = params.datasets ?? [[3, 10], [30, 100], [300, 1000]]
  const noun = params.noun ?? 'users'
  const W = 720
  const H = 400
  const M = { top: 112, right: 34, bottom: 52, left: 56 }

  const x = d3.scaleLinear([0, 1], [M.left, W - M.right])
  const y = d3.scaleLinear([0, 1], [H - M.bottom, M.top])
  const line = d3.line().x((p) => x(p[0])).y((p) => y(p[1]))

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', `Prior Beta(${a}, ${b}), likelihood and posterior for growing data; the MLE and the MAP estimate move together`)

  svg.append('g').attr('transform', `translate(0,${H - M.bottom})`)
    .call(d3.axisBottom(x).ticks(5)).attr('font-size', 16).attr('color', NAVY)
  svg.append('text').attr('x', W - M.right).attr('y', H - 12).attr('text-anchor', 'end')
    .attr('fill', NAVY).attr('font-size', 18).text(params.xLabel ?? 'θ')
  svg.append('text')
    .attr('transform', `translate(${M.left - 16},${(M.top + H - M.bottom) / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle').attr('fill', NAVY).attr('font-size', 16).text('density (scale per step)')

  const title = svg.append('text').attr('x', W / 2).attr('y', 24).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 22)

  // legend, top right inside the plot
  const legend = svg.append('g').attr('transform', `translate(${W - M.right - 220},${M.top + 4})`)
  ;[['prior', GRAY, '6 5'], ['likelihood', TEAL, null], ['posterior', NAVY, null]].forEach(([t, c, dash], i) => {
    legend.append('line').attr('x1', 0).attr('x2', 34).attr('y1', i * 28).attr('y2', i * 28)
      .attr('stroke', c).attr('stroke-width', dash ? 2.5 : 4).attr('stroke-dasharray', dash)
    legend.append('text').attr('x', 44).attr('y', i * 28 + 6).attr('fill', c).attr('font-size', 19).text(t)
  })

  const priorPath = svg.append('path').attr('fill', 'none').attr('stroke', GRAY)
    .attr('stroke-width', 2.5).attr('stroke-dasharray', '6 5')
  const likPath = svg.append('path').attr('fill', 'none').attr('stroke', TEAL).attr('stroke-width', 4)
  const postPath = svg.append('path').attr('fill', 'none').attr('stroke', NAVY).attr('stroke-width', 4)

  const marker = (colour, row) => {
    const g = svg.append('g')
    g.append('line').attr('class', 'stem').attr('y1', y(0)).attr('y2', row + 8)
      .attr('stroke', colour).attr('stroke-width', 2.5).attr('stroke-dasharray', '5 4')
    g.append('text').attr('class', 'lab').attr('y', row).attr('fill', colour)
      .attr('font-size', 21).attr('font-weight', 'bold')
    return g
  }
  const mleMark = marker(TEAL, M.top - 56)
  const mapMark = marker(NAVY, M.top - 26)

  const place = (g, at, text) => {
    const right = at > 0.6
    g.select('.stem').attr('x1', x(at)).attr('x2', x(at))
    g.select('.lab').attr('x', x(at) + (right ? -8 : 8))
      .attr('text-anchor', right ? 'end' : 'start').text(text)
  }

  const priorPts = betaGrid(a, b)

  function render(i, animate) {
    const [h, n] = datasets[Math.max(0, Math.min(i, datasets.length - 1))]
    const lik = betaGrid(h + 1, n - h + 1)
    const post = betaGrid(a + h, b + n - h)
    const yMax = Math.max(...priorPts.map((p) => p[1]), ...lik.map((p) => p[1]), ...post.map((p) => p[1])) * 1.05
    y.domain([0, yMax])
    const t = (sel) => (animate ? sel.transition().duration(600) : sel)
    t(priorPath).attr('d', line(priorPts))
    t(likPath).attr('d', line(lik))
    t(postPath).attr('d', line(post))
    const mle = h / n
    const map = (h + a - 1) / (n + a + b - 2)
    const w = (a + b - 2) / (n + a + b - 2)
    place(mleMark, mle, `MLE ${fmt(mle)}`)
    place(mapMark, map, `MAP ${fmt(map)}`)
    title.text(`${h} of ${n} ${noun}, prior Beta(${a}, ${b}) — prior's weight in MAP ${Math.round(w * 100)}%`)
  }

  let first = true
  const set = (i) => { render(i, !first); first = false }
  set(0)
  return { setStep: set }
}
