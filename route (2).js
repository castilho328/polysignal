'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useRouter } from 'next/navigation'

const CATEGORIES = [
  { key: 'all', label: 'Todos' },
  { key: 'politics', label: 'Política' },
  { key: 'sports', label: 'Esportes' },
  { key: 'crypto', label: 'Crypto' },
  { key: 'economy', label: 'Economia' },
]

function fmt(n) {
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(1) + 'M'
  if (n >= 1000) return '$' + Math.round(n / 1000) + 'K'
  return '$' + n
}

function daysLeft(d) {
  if (!d) return '—'
  const diff = Math.ceil((new Date(d) - new Date()) / 86400000)
  return diff > 0 ? diff + 'd' : 'Encerrado'
}

function ScoreBadge({ score }) {
  if (score >= 6) return <span style={badge('#EAF3DE', '#27500A')}>Alta oportunidade</span>
  if (score >= 4) return <span style={badge('#FAEEDA', '#633806')}>Oportunidade média</span>
  return <span style={badge('#FCEBEB', '#791F1F')}>Baixa prioridade</span>
}

function badge(bg, color) {
  return { background: bg, color, fontSize: 11, fontWeight: 500, padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap' }
}

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [markets, setMarkets] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [aiCache, setAiCache] = useState({})
  const [analyzing, setAnalyzing] = useState({})

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.push('/login'); return }
      setUser(session.user)
      loadSubscription(session.user.id)
      loadMarkets()
    })
  }, [])

  useEffect(() => { loadMarkets() }, [category])

  async function loadSubscription(userId) {
    const { data } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .single()
    setSubscription(data)
  }

  async function loadMarkets() {
    setLoading(true)
    try {
      const res = await fetch(`/api/markets?category=${category}&limit=20`)
      const data = await res.json()
      setMarkets(data.markets || [])
    } catch {
      setMarkets([])
    } finally {
      setLoading(false)
    }
  }

  async function analyzeMarket(market) {
    setAnalyzing(prev => ({ ...prev, [market.id]: true }))
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ market })
      })
      const data = await res.json()
      setAiCache(prev => ({ ...prev, [market.id]: data.analysis }))
    } catch {
      setAiCache(prev => ({ ...prev, [market.id]: 'Erro ao gerar análise. Tente novamente.' }))
    } finally {
      setAnalyzing(prev => ({ ...prev, [market.id]: false }))
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const trialDaysLeft = subscription?.trial_end
    ? Math.max(0, Math.ceil((new Date(subscription.trial_end) - new Date()) / 86400000))
    : null

  const s = {
    container: { maxWidth: 900, margin: '0 auto', padding: '0 16px 40px' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 0 24px', borderBottom: '0.5px solid var(--color-border-tertiary)', marginBottom: 24 },
    logo: { fontSize: 18, fontWeight: 500 },
    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(0,1fr))', gap: 10, marginBottom: 24 },
    statCard: { background: 'var(--color-background-secondary)', borderRadius: 8, padding: '12px 14px', textAlign: 'center' },
    statVal: { fontSize: 22, fontWeight: 500, color: 'var(--color-text-primary)' },
    statLabel: { fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 2 },
    filters: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
    card: { background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 12, padding: '16px 18px', marginBottom: 12 },
    cardTop: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
    title: { fontSize: 14, fontWeight: 500, lineHeight: 1.5, flex: 1 },
    metaGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 12 },
    metaItem: { background: 'var(--color-background-secondary)', borderRadius: 8, padding: '8px 10px' },
    metaLabel: { fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 2 },
    metaVal: { fontSize: 14, fontWeight: 500 },
    prices: { display: 'flex', gap: 8, marginBottom: 12 },
    priceYes: { flex: 1, background: '#EAF3DE', borderRadius: 8, padding: '10px', textAlign: 'center' },
    priceNo: { flex: 1, background: '#FCEBEB', borderRadius: 8, padding: '10px', textAlign: 'center' },
    aiSection: { borderTop: '0.5px solid var(--color-border-tertiary)', paddingTop: 12 },
    aiLabel: { fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 },
    aiText: { fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7 },
    trialBanner: { background: '#FAEEDA', border: '0.5px solid #FAC775', borderRadius: 8, padding: '10px 14px', marginBottom: 20, fontSize: 13, color: '#633806', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  }

  return (
    <div style={s.container}>
      <div style={s.header}>
        <div style={s.logo}>Poly<span style={{ color: '#378ADD' }}>Signal</span> AI</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{user?.email}</span>
          <button onClick={handleLogout} style={{ fontSize: 12 }}>Sair</button>
        </div>
      </div>

      {subscription?.status === 'trial' && trialDaysLeft !== null && (
        <div style={s.trialBanner}>
          <span>Período de teste — {trialDaysLeft} {trialDaysLeft === 1 ? 'dia restante' : 'dias restantes'}</span>
          <a href="https://kiwify.com.br/SEU_PRODUTO" target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#854F0B', fontWeight: 500 }}>Assinar agora</a>
        </div>
      )}

      <div style={s.statsGrid}>
        <div style={s.statCard}><div style={s.statVal}>{markets.length}</div><div style={s.statLabel}>mercados ativos</div></div>
        <div style={s.statCard}><div style={s.statVal}>{markets.filter(m => m.score >= 6).length}</div><div style={s.statLabel}>oportunidades altas</div></div>
        <div style={s.statCard}><div style={s.statVal}>{markets.length ? fmt(Math.round(markets.reduce((s, m) => s + m.volume, 0) / markets.length)) : '—'}</div><div style={s.statLabel}>volume médio</div></div>
        <div style={s.statCard}><div style={s.statVal}>{Object.keys(aiCache).length}</div><div style={s.statLabel}>analisados por IA</div></div>
      </div>

      <div style={s.filters}>
        {CATEGORIES.map(c => (
          <button key={c.key}
            onClick={() => setCategory(c.key)}
            style={{
              fontSize: 12, padding: '5px 14px', borderRadius: 20, cursor: 'pointer',
              background: category === c.key ? '#E6F1FB' : 'var(--color-background-primary)',
              color: category === c.key ? '#0C447C' : 'var(--color-text-secondary)',
              border: category === c.key ? '0.5px solid #85B7EB' : '0.5px solid var(--color-border-secondary)',
            }}>
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-secondary)', fontSize: 14 }}>Carregando mercados...</div>
      ) : markets.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-secondary)', fontSize: 14 }}>Nenhum mercado encontrado.</div>
      ) : (
        markets.map(market => (
          <div key={market.id} style={s.card}>
            <div style={s.cardTop}>
              <div style={s.title}>{market.title}</div>
              <ScoreBadge score={market.score} />
            </div>

            <div style={s.metaGrid}>
              <div style={s.metaItem}><div style={s.metaLabel}>Volume</div><div style={s.metaVal}>{fmt(market.volume)}</div></div>
              <div style={s.metaItem}><div style={s.metaLabel}>Liquidez</div><div style={s.metaVal}>{fmt(market.liquidity)}</div></div>
              <div style={s.metaItem}><div style={s.metaLabel}>Prazo</div><div style={s.metaVal}>{daysLeft(market.endDate)}</div></div>
            </div>

            <div style={s.prices}>
              <div style={s.priceYes}>
                <div style={{ fontSize: 11, fontWeight: 500, color: '#3B6D11', marginBottom: 2 }}>YES</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: '#27500A' }}>{(market.yesPrice * 100).toFixed(0)}¢</div>
              </div>
              <div style={s.priceNo}>
                <div style={{ fontSize: 11, fontWeight: 500, color: '#A32D2D', marginBottom: 2 }}>NO</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: '#791F1F' }}>{(market.noPrice * 100).toFixed(0)}¢</div>
              </div>
            </div>

            <div style={s.aiSection}>
              <div style={s.aiLabel}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#378ADD', display: 'inline-block' }}></span>
                Análise IA
              </div>
              {aiCache[market.id] ? (
                <div style={s.aiText}>{aiCache[market.id]}</div>
              ) : (
                <button
                  onClick={() => analyzeMarket(market)}
                  disabled={analyzing[market.id]}
                  style={{ fontSize: 12, padding: '6px 14px', cursor: analyzing[market.id] ? 'wait' : 'pointer' }}>
                  {analyzing[market.id] ? 'Analisando...' : 'Analisar com IA ↗'}
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
