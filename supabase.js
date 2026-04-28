// /api/analyze — Gera análise de mercado via Claude API

import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  // Verifica autenticação
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) return res.status(401).json({ error: 'Unauthorized' })

  const { market } = req.body
  if (!market) return res.status(400).json({ error: 'Market data required' })

  const days = market.endDate
    ? Math.max(1, Math.ceil((new Date(market.endDate) - new Date()) / 86400000))
    : 90

  const edge = (Math.abs(market.yesPrice - 0.5) * 100).toFixed(0)
  const bias = market.yesPrice > 0.5 ? 'YES' : 'NO'

  const categoryContext = {
    sports: 'Considere forma recente, histórico de confrontos, lesões e fatores de vantagem em casa.',
    politics: 'Analise pesquisas recentes, momentum político, cobertura de mídia e base eleitoral.',
    crypto: 'Considere tendência técnica, sentiment do mercado, eventos macro e correlações.',
    economy: 'Avalie dados macroeconômicos recentes, postura do Fed e expectativas de mercado.',
  }

  const contextHint = categoryContext[market.category] || ''

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `Você é um analista sênior de mercados de predição especializado na PolyMarket.
Sua análise é objetiva, baseada em dados e ajuda traders a identificar valor.
Responda sempre em português brasileiro.
Nunca prometa retornos financeiros. Seja direto e conciso.`,
        messages: [{
          role: 'user',
          content: `Analise este mercado de predição em exatamente 3 parágrafos curtos:

Mercado: "${market.title}"
Categoria: ${market.category}
Preço YES: ${(market.yesPrice * 100).toFixed(0)}¢ | Preço NO: ${(market.noPrice * 100).toFixed(0)}¢
Volume total: $${(market.volume / 1000000).toFixed(2)}M
Liquidez: $${(market.liquidity / 1000).toFixed(0)}K
Dias até encerramento: ${days}
Viés do mercado: ${bias} com edge de ${edge}%

${contextHint}

Parágrafo 1 — O que o preço atual revela sobre o consenso do mercado.
Parágrafo 2 — Qual lado (YES ou NO) oferece mais valor e por quê.
Parágrafo 3 — Nível de risco e o que pode invalidar a tese.

Não use listas, bullets ou markdown. Apenas parágrafos diretos.`
        }]
      })
    })

    const data = await response.json()
    const analysis = data.content?.map(b => b.text || '').join('') || 'Análise indisponível.'

    // Salva no histórico
    await supabase.from('signal_history').insert({
      market_id: String(market.id),
      market_title: market.title,
      category: market.category,
      yes_price: market.yesPrice,
      no_price: market.noPrice,
      volume: market.volume,
      liquidity: market.liquidity,
      score: market.score,
      ai_analysis: analysis,
    })

    return res.status(200).json({ analysis })

  } catch (err) {
    console.error('Analyze error:', err)
    return res.status(500).json({ error: 'Failed to generate analysis' })
  }
}
