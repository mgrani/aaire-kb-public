// Perplexity computed on one short text (docs/PEDAGOGIC_CONCEPT.md,
// Principle 6 tier 2). For each token t_s the model's probability of the
// observed token given the tokens before it, q(t_s | t_<s); its cost
// −ln q; the mean cost, the cross-entropy per token CE; and PP = e^CE, the
// number of equally likely tokens with the same cross-entropy.
//
// Steps: 0 the text · 1 q for each observed token (context of the last token
// bracketed) · 2 −ln q per token · 3 the mean: CE · 4 PP = e^CE.
//
// params:
//   tokens: [[token, q], …] (default: the transfer was flagged as fraud, with
//           illustrative probabilities)

const NAVY = '#164374'
const TEAL = '#0083A1'
const AMBER = '#d97706'
const VIOLET = '#7c3aed'
const GRAY = '#9aa5b1'

const TOKENS = [['the', 0.2], ['transfer', 0.05], ['was', 0.4], ['flagged', 0.1], ['as', 0.5], ['fraud', 0.46]]

export async function mount(el, { d3, params, steps }) {
  const tokens = params.tokens ?? TOKENS
  const N = tokens.length
  const cost = tokens.map(([, q]) => -Math.log(q))
  const ce = d3.mean(cost)
  const pp = Math.exp(ce)

  const W = 1000
  const H = 244
  const x0 = 230
  const dx = (W - x0 - 20) / N
  const cx = (s) => x0 + dx * s + dx / 2
  const rowTok = 50
  const base = 140
  const qScale = d3.scaleLinear([0, 0.6], [0, 50])
  const rowCost = 168

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', `Perplexity of a six-token text: probabilities of the observed tokens, their costs minus log q, mean cross-entropy ${ce.toFixed(2)} nats, perplexity ${pp.toFixed(1)}`)

  const label = (y, t, colour) => svg.append('text').attr('x', 10).attr('y', y).attr('fill', colour)
    .attr('font-size', 19).attr('font-weight', 'bold').text(t)

  // tokens
  label(rowTok + 6, 'text t_s', TEAL)
  tokens.forEach(([t], s) => {
    svg.append('rect').attr('x', cx(s) - dx / 2 + 8).attr('y', rowTok - 20).attr('width', dx - 16)
      .attr('height', 40).attr('rx', 6).attr('fill', '#ffffff').attr('stroke', TEAL).attr('stroke-width', 2)
    svg.append('text').attr('x', cx(s)).attr('y', rowTok + 7).attr('text-anchor', 'middle')
      .attr('fill', TEAL).attr('font-size', 20).text(t)
  })

  // q for each observed token, and the context of the last one
  const qs = svg.append('g')
  label(base - 30, 'q(t_s | t_<s)', NAVY).attr('class', 'q-label')
  tokens.forEach(([, q], s) => {
    qs.append('rect').attr('x', cx(s) - 22).attr('y', base - qScale(q)).attr('width', 44)
      .attr('height', qScale(q)).attr('fill', NAVY)
    qs.append('text').attr('x', cx(s)).attr('y', base - qScale(q) - 7).attr('text-anchor', 'middle')
      .attr('fill', NAVY).attr('font-size', 17).text(q.toFixed(2))
  })
  qs.append('line').attr('x1', x0).attr('x2', W - 20).attr('y1', base).attr('y2', base)
    .attr('stroke', GRAY).attr('stroke-width', 1.5)
  const ctx = svg.append('g')
  const by = rowTok - 24
  ctx.append('path')
    .attr('d', `M${cx(0) - dx / 2 + 10},${by} v-8 H${cx(N - 2) + dx / 2 - 10} v8`)
    .attr('fill', 'none').attr('stroke', AMBER).attr('stroke-width', 2.5)
  ctx.append('text').attr('x', 10).attr('y', by - 2).attr('fill', AMBER).attr('font-size', 16)
    .attr('font-weight', 'bold').text(`context t_<${N} of "${tokens[N - 1][0]}"`)
  const qLabel = svg.select('.q-label')

  // costs
  const costs = svg.append('g')
  label(rowCost + 6, '−ln q', VIOLET).attr('class', 'c-label')
  cost.forEach((c, s) => {
    costs.append('text').attr('x', cx(s)).attr('y', rowCost + 6).attr('text-anchor', 'middle')
      .attr('fill', VIOLET).attr('font-size', 19).attr('font-weight', 'bold').text(c.toFixed(2))
  })
  const cLabel = svg.select('.c-label')

  // mean and perplexity
  const meanRow = svg.append('text').attr('x', 10).attr('y', 204).attr('fill', VIOLET)
    .attr('font-size', 19)
    .text(`CE = (${cost.map((c) => c.toFixed(2)).join(' + ')}) / ${N} = ${ce.toFixed(2)} nats per token`)
  const ppRow = svg.append('text').attr('x', 10).attr('y', 236).attr('fill', NAVY)
    .attr('font-size', 19).attr('font-weight', 'bold')
    .text(`PP = e^CE = e^${ce.toFixed(2)} = ${pp.toFixed(1)}: as uncertain as a uniform choice among ${pp.toFixed(1)} tokens`)

  const caption = svg.append('text').attr('display', 'none').attr('x', W / 2).attr('y', 16).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 19)
  const captions = [
    'A text of six tokens',
    'The model\'s probability of each observed token, given the tokens before it',
    'The cost of each token: −ln q, the cross-entropy of one position',
    'Their mean: the cross-entropy per token, the training loss',
    'Perplexity: the cross-entropy, back on the scale of choices',
  ]

  function render(step) {
    qs.attr('opacity', step >= 1 ? 1 : 0)
    qLabel.attr('opacity', step >= 1 ? 1 : 0)
    ctx.attr('opacity', step === 1 ? 1 : 0)
    costs.attr('opacity', step >= 2 ? 1 : 0)
    cLabel.attr('opacity', step >= 2 ? 1 : 0)
    meanRow.attr('opacity', step >= 3 ? 1 : 0)
    ppRow.attr('opacity', step >= 4 ? 1 : 0)
    caption.text(captions[Math.min(step, 4)])
  }
  render(steps)
  return { setStep: render }
}
