// A deep network as learned features plus softmax regression, trained on the
// next token of a text (docs/PEDAGOGIC_CONCEPT.md, Principle 6 tier 2).
// The context tokens x pass through hidden layers φ(x; θ), the basis of
// Linear Regression by Least Squares with parameters of its own; a softmax
// layer W turns φ into one score per vocabulary token; the loss is the
// cross-entropy of the observed next token plus a Gaussian-prior penalty.
//
// Steps: 0 the architecture · 1 forward pass · 2 loss (cross-entropy +
// penalty) · 3 backward pass (q − y, error × feature, chain rule) · 4 the
// window slides over a text: a language model.
//
// params:
//   context: preceding tokens (default the transfer was flagged as)
//   vocab:   [[token, q], …] predicted probabilities, the target first
//   text:    the training text, as tokens, containing context and target

const NAVY = '#164374'
const TEAL = '#0083A1'
const AMBER = '#d97706'
const RED = '#dc2626'
const GRAY = '#9aa5b1'
const LIGHT = '#edf2f7'

const CONTEXT = ['the', 'transfer', 'was', 'flagged', 'as']
const VOCAB = [['fraud', 0.46], ['suspicious', 0.21], ['urgent', 0.08], ['valid', 0.05], ['… (10⁵)', 0.2]]
const TEXT = ['…', 'the', 'transfer', 'was', 'flagged', 'as', 'fraud', 'by', 'the', 'bank', '…']

export async function mount(el, { d3, params, steps }) {
  const context = params.context ?? CONTEXT
  const vocab = params.vocab ?? VOCAB
  const text = params.text ?? TEXT
  const loss = -Math.log(vocab[0][1])

  const W = 1000
  const H = 480
  const top = 100
  const gap = 50
  const n = 5
  const ry = (i) => top + i * gap
  const X = { tok: 70, h1: 235, h2: 335, z: 470, q: 520, loss: 790 }
  const qw = 260 // bar length for q = 1

  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'A deep network for next-token prediction: context tokens, learned features phi of x and theta, a softmax layer, probabilities over the vocabulary, cross-entropy loss plus penalty; forward and backward pass')

  // boxes: φ(x; θ) and the softmax layer
  svg.append('rect').attr('x', X.h1 - 45).attr('y', ry(0) - 24).attr('width', X.h2 - X.h1 + 90)
    .attr('height', ry(n - 1) - ry(0) + 48).attr('rx', 14).attr('fill', LIGHT).attr('stroke', NAVY)
    .attr('stroke-dasharray', '6 4')
  svg.append('rect').attr('x', X.z - 26).attr('y', ry(0) - 24).attr('width', 52)
    .attr('height', ry(n - 1) - ry(0) + 48).attr('rx', 14).attr('fill', LIGHT).attr('stroke', NAVY)
  const head = (x, t, sub, anchor = 'middle') => {
    svg.append('text').attr('x', x).attr('y', top - 52).attr('text-anchor', anchor).attr('fill', NAVY)
      .attr('font-size', 20).attr('font-weight', 'bold').text(t)
    svg.append('text').attr('x', x).attr('y', top - 33).attr('text-anchor', anchor).attr('fill', NAVY)
      .attr('font-size', 17).text(sub)
  }
  head(X.tok, 'context x', 'preceding tokens')
  head((X.h1 + X.h2) / 2, 'φ(x; θ)', 'learned features, deep')
  head(X.z, 'z = Wᵀφ', 'softmax layer')
  head(X.q + 10, 'q = softmax(z)', 'one per vocabulary token', 'start')

  // edges
  const edges = svg.append('g').attr('fill', 'none')
  const link = (x1, x2, dense) => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!dense && i !== j) continue
        edges.append('line').attr('x1', x1).attr('x2', x2).attr('y1', ry(i)).attr('y2', ry(j))
      }
    }
  }
  link(X.tok + 50, X.h1 - 11, true)
  link(X.h1 + 11, X.h2 - 11, true)
  link(X.h2 + 11, X.z - 13, true)
  link(X.z + 13, X.q, false)

  // nodes
  context.slice(0, n).forEach((t, i) => {
    svg.append('rect').attr('x', X.tok - 50).attr('y', ry(i) - 16).attr('width', 100).attr('height', 32)
      .attr('rx', 6).attr('fill', '#ffffff').attr('stroke', TEAL).attr('stroke-width', 2)
    svg.append('text').attr('x', X.tok).attr('y', ry(i) + 6).attr('text-anchor', 'middle')
      .attr('fill', TEAL).attr('font-size', 19).text(t)
  })
  for (const cx of [X.h1, X.h2]) {
    for (let i = 0; i < n; i++) {
      svg.append('circle').attr('cx', cx).attr('cy', ry(i)).attr('r', 11)
        .attr('fill', '#ffffff').attr('stroke', NAVY).attr('stroke-width', 2)
    }
  }
  for (let i = 0; i < n; i++) {
    svg.append('circle').attr('cx', X.z).attr('cy', ry(i)).attr('r', 13)
      .attr('fill', '#ffffff').attr('stroke', NAVY).attr('stroke-width', 2.5)
  }

  // probabilities
  const bars = svg.append('g')
  vocab.slice(0, n).forEach(([t, p], i) => {
    const g = bars.append('g').attr('class', i === 0 ? 'target' : 'other')
    g.append('rect').attr('x', X.q).attr('y', ry(i) - 11).attr('width', p * qw).attr('height', 22)
      .attr('fill', NAVY)
    g.append('text').attr('x', X.q + p * qw + 8).attr('y', ry(i) + 6).attr('fill', NAVY)
      .attr('font-size', 19).text(`${t}  ${p.toFixed(2)}`)
  })

  // loss
  const lossBox = svg.append('g')
  lossBox.append('rect').attr('x', X.loss).attr('y', ry(0) - 24).attr('width', W - X.loss - 10)
    .attr('height', 170).attr('rx', 12).attr('fill', '#ffffff').attr('stroke', TEAL).attr('stroke-width', 2)
  const lt = (dy, t, colour, bold) => lossBox.append('text').attr('x', X.loss + 14).attr('y', ry(0) + dy)
    .attr('fill', colour).attr('font-size', 19).attr('font-weight', bold ? 'bold' : 'normal').text(t)
  lt(4, `next token y: ${vocab[0][0]}`, TEAL, true)
  lt(36, `−ln q_${vocab[0][0]} = ${loss.toFixed(2)}`, NAVY, false)
  lt(64, 'cross-entropy', NAVY, false)
  lt(98, '+ λ(‖W‖² + ‖θ‖²)', RED, true)
  lt(126, 'Gaussian prior', RED, false)

  // forward and backward bands
  const bandY = ry(n - 1) + 52
  const fwd = svg.append('g')
  fwd.append('line').attr('x1', X.tok - 50).attr('x2', X.loss - 20).attr('y1', bandY).attr('y2', bandY)
    .attr('stroke', NAVY).attr('stroke-width', 3)
  fwd.append('path').attr('d', `M${X.loss - 20},${bandY - 7} L${X.loss - 6},${bandY} L${X.loss - 20},${bandY + 7} Z`)
    .attr('fill', NAVY)
  fwd.append('text').attr('x', X.tok - 50).attr('y', bandY - 9).attr('fill', NAVY).attr('font-size', 19)
    .attr('font-weight', 'bold').text('forward: x → φ(x; θ) → z → q → loss')

  const back = svg.append('g')
  const by = bandY + 36
  back.append('line').attr('x1', X.tok - 36).attr('x2', X.loss - 6).attr('y1', by).attr('y2', by)
    .attr('stroke', AMBER).attr('stroke-width', 3)
  back.append('path').attr('d', `M${X.tok - 36},${by - 7} L${X.tok - 50},${by} L${X.tok - 36},${by + 7} Z`)
    .attr('fill', AMBER)
  back.append('text').attr('x', X.tok - 50).attr('y', by + 24).attr('fill', AMBER).attr('font-size', 19)
    .attr('font-weight', 'bold')
    .text('backward: ∂L/∂z_k = q_k − y_k  →  ∂L/∂w_k = (q_k − y_k) φ + 2λw_k  →  ∂L/∂θ by the chain rule')

  // the training text and the sliding window
  const lm = svg.append('g')
  const ty = H - 18
  let tx = X.tok - 50
  const ctxStart = text.indexOf(context[0])
  const targetAt = ctxStart + context.length
  lm.append('text').attr('x', tx).attr('y', ty).attr('fill', NAVY).attr('font-size', 19)
    .attr('font-weight', 'bold').text('text:')
  tx += 58
  text.forEach((t, i) => {
    const inCtx = i >= ctxStart && i < targetAt
    const isTarget = i === targetAt
    lm.append('text').attr('x', tx).attr('y', ty).attr('font-size', 19)
      .attr('fill', isTarget ? TEAL : inCtx ? TEAL : GRAY)
      .attr('font-weight', isTarget ? 'bold' : 'normal')
      .attr('text-decoration', inCtx ? 'underline' : 'none').text(t)
    tx += t.length * 10.3 + 11 // estimate: hidden slides report no text length
  })
  lm.append('text').attr('x', tx + 12).attr('y', ty).attr('fill', NAVY).attr('font-size', 19)
    .text('→ slide on, repeat: a language model')

  const caption = svg.append('text').attr('x', W / 2).attr('y', 18).attr('text-anchor', 'middle')
    .attr('fill', NAVY).attr('font-size', 23)
  const captions = [
    'Learned features φ(x; θ), then softmax regression',
    'Forward pass: probabilities for every token',
    'Loss: cross-entropy of the observed token + penalty',
    'Backward pass: error × feature, passed back by the chain rule',
    'Every position of every text: a language model',
  ]

  function render(step) {
    edges.selectAll('line')
      .attr('stroke', step >= 3 ? AMBER : step >= 1 ? NAVY : GRAY)
      .attr('stroke-opacity', step >= 1 ? 0.45 : 0.3).attr('stroke-width', 1.4)
    bars.attr('opacity', step >= 1 ? 1 : 0)
    bars.selectAll('g.target rect').attr('fill', step >= 2 ? TEAL : NAVY)
    bars.selectAll('g.other').attr('opacity', step >= 2 ? 0.55 : 1)
    fwd.attr('opacity', step >= 1 ? 1 : 0)
    lossBox.attr('opacity', step >= 2 ? 1 : 0)
    back.attr('opacity', step >= 3 ? 1 : 0)
    lm.attr('opacity', step >= 4 ? 1 : 0)
    caption.text(captions[Math.min(step, 4)])
  }
  render(steps)
  return { setStep: render }
}
