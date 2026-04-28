// /api/markets — Busca mercados da PolyMarket e aplica scoring

const POLYMARKET_API = 'https://gamma-api.polymarket.com'

function scoreMarket(market) {
  let score = 0

  // Liquidez
  const liq = parseFloat(market.liquidity || 0)
  if (liq > 800000) score += 3
  else if (liq > 200000) score += 2
  else score += 1

  // Edge de preço (distância do 50/50)
  const yesPrice = parseFloat(market.outcomePrices?.[0] || 0.5)
  const edge = Math.abs(yesPrice - 0.5)
  if (edge > 0.2) score += 2
  else if (edge > 0.08) score += 1

  // Prazo
  const daysLeft = market.endDate
    ? Math.ceil((new Date(market.endDate) - new Date()) / 86400000)
    : 999
  if (daysLeft < 30) score += 3
  else if (daysLeft < 90) score += 2
  else score += 1

  return Math.min(score, 8)
}

function detectCategory(title = '') {
  const t = title.toLowerCase()
  if (t.includes('bitcoin') || t.includes('ethereum') || t.includes('crypto') || t.includes('btc') || t.includes('eth')) return 'crypto'
  if (t.includes('election') || t.includes('president') || t.includes('trump') || t.includes('congress') || t.includes('vote') || t.includes('senate')) return 'politics'
  if (t.includes('nba') || t.includes('nfl') || t.includes('soccer') || t.includes('football') || t.includes('championship') || t.includes('league')) return 'sports'
  if (t.includes('fed') || t.includes('inflation') || t.includes('rate') || t.includes('gdp') || t.includes('recession') || t.includes('stock')) return 'economy'
  return 'other'
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { category = 'all', limit = 20 } = req.query

  try {
    // Busca mercados ativos com maior volume
    const response = await fetch(
      `${POLYMARKET_API}/markets?active=true&closed=false&limit=50&order=volume&ascending=false`,
      { headers: { 'Accept': 'application/json' } }
    )

    if (!response.ok) throw new Error('PolyMarket API error')

    const markets = await response.json()

    // Normaliza e enriquece
    let processed = markets
      .filter(m => m.active && !m.closed && m.liquidity > 10000)
      .map(m => {
        const prices = m.outcomePrices ? JSON.parse(m.outcomePrices) : [0.5, 0.5]
        const yesPrice = parseFloat(prices[0])
        const noPrice = parseFloat(prices[1] || 1 - yesPrice)
        const category = detectCategory(m.question || m.title)

        return {
          id: m.id,
          title: m.question || m.title,
          category,
          volume: parseFloat(m.volume || 0),
          liquidity: parseFloat(m.liquidity || 0),
          endDate: m.endDate,
          yesPrice: parseFloat(yesPrice.toFixed(2)),
          noPrice: parseFloat(noPrice.toFixed(2)),
          score: scoreMarket({ ...m, outcomePrices: prices, endDate: m.endDate }),
          slug: m.slug,
        }
      })
      .sort((a, b) => b.score - a.score)

    // Filtra por categoria
    if (category !== 'all') {
      processed = processed.filter(m => m.category === category)
    }

    return res.status(200).json({
      markets: processed.slice(0, parseInt(limit)),
      total: processed.length,
      timestamp: new Date().toISOString(),
    })

  } catch (err) {
    console.error('Markets API error:', err)
    // Fallback com dados mock em caso de erro na API
    return res.status(200).json({
      markets: getMockMarkets(category),
      total: 8,
      timestamp: new Date().toISOString(),
      fallback: true,
    })
  }
}

function getMockMarkets(category) {
  const all = [
    { id: '1', title: 'Will the Fed cut interest rates before July 2025?', category: 'economy', volume: 2840000, liquidity: 920000, endDate: '2025-07-01', yesPrice: 0.44, noPrice: 0.56, score: 7 },
    { id: '2', title: 'Will Bitcoin reach $120,000 before August 2025?', category: 'crypto', volume: 3100000, liquidity: 1200000, endDate: '2025-08-01', yesPrice: 0.38, noPrice: 0.62, score: 7 },
    { id: '3', title: 'Will Donald Trump sign a major immigration bill in 2025?', category: 'politics', volume: 1920000, liquidity: 650000, endDate: '2025-12-31', yesPrice: 0.31, noPrice: 0.69, score: 6 },
    { id: '4', title: 'Will the NBA Finals 2025 go to 7 games?', category: 'sports', volume: 880000, liquidity: 310000, endDate: '2025-06-25', yesPrice: 0.29, noPrice: 0.71, score: 6 },
    { id: '5', title: 'Will Ethereum ETF net inflows exceed $5B in Q2 2025?', category: 'crypto', volume: 1450000, liquidity: 480000, endDate: '2025-06-30', yesPrice: 0.52, noPrice: 0.48, score: 6 },
    { id: '6', title: 'Will inflation in the US drop below 2.5% by end of 2025?', category: 'economy', volume: 1680000, liquidity: 560000, endDate: '2025-12-31', yesPrice: 0.41, noPrice: 0.59, score: 5 },
    { id: '7', title: 'Will Real Madrid win the UEFA Champions League 2024-25?', category: 'sports', volume: 3400000, liquidity: 1100000, endDate: '2025-05-31', yesPrice: 0.23, noPrice: 0.77, score: 7 },
    { id: '8', title: 'Will Solana reach $400 before September 2025?', category: 'crypto', volume: 990000, liquidity: 320000, endDate: '2025-09-01', yesPrice: 0.35, noPrice: 0.65, score: 5 },
  ]
  return category === 'all' ? all : all.filter(m => m.category === category)
}
