'use client'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` }
    })
    if (error) { setError('Email não encontrado ou erro de envio.'); setLoading(false); return }
    setSent(true)
    setLoading(false)
  }

  const s = {
    wrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
    card: { background: 'var(--color-background-primary)', border: '0.5px solid var(--color-border-tertiary)', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 380 },
    logo: { fontSize: 22, fontWeight: 500, textAlign: 'center', marginBottom: 8 },
    sub: { fontSize: 13, color: 'var(--color-text-secondary)', textAlign: 'center', marginBottom: 28 },
    label: { fontSize: 12, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 },
    error: { fontSize: 12, color: '#A32D2D', background: '#FCEBEB', padding: '8px 12px', borderRadius: 8, marginTop: 10 },
    success: { textAlign: 'center', padding: '1rem 0' },
  }

  if (sent) return (
    <div style={s.wrap}>
      <div style={s.card}>
        <div style={s.logo}>Poly<span style={{ color: '#378ADD' }}>Signal</span> AI</div>
        <div style={s.success}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📬</div>
          <p style={{ fontWeight: 500, marginBottom: 8 }}>Link enviado!</p>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>Verifique seu email <strong>{email}</strong> e clique no link para acessar o dashboard.</p>
        </div>
      </div>
    </div>
  )

  return (
    <div style={s.wrap}>
      <div style={s.card}>
        <div style={s.logo}>Poly<span style={{ color: '#378ADD' }}>Signal</span> AI</div>
        <p style={s.sub}>Entre com o email da sua assinatura</p>
        <form onSubmit={handleLogin}>
          <label style={s.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="seu@email.com"
            required
            style={{ width: '100%', marginBottom: 14 }}
          />
          <button type="submit" disabled={loading} style={{ width: '100%', padding: '10px' }}>
            {loading ? 'Enviando...' : 'Enviar link de acesso'}
          </button>
          {error && <div style={s.error}>{error}</div>}
        </form>
        <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', textAlign: 'center', marginTop: 20 }}>
          Ainda não assina? <a href="/" style={{ color: '#378ADD' }}>Ver planos</a>
        </p>
      </div>
    </div>
  )
}
