"use client"

import { useState } from 'react'
import { Target, ArrowRight, AlertTriangle, RefreshCw } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

function solveRequiredReturn(initial: number, monthly: number, years: number, target: number): number {
  // Newton-Raphson on FV = initial*(1+r)^n + monthly*12*[((1+r)^n - 1)/r]
  const n = years
  let r = 0.07
  for (let i = 0; i < 100; i++) {
    const rn = Math.pow(1 + r, n)
    const fv = initial * rn + (r === 0 ? monthly * 12 * n : monthly * 12 * ((rn - 1) / r))
    const dfv = initial * n * Math.pow(1 + r, n - 1) +
      (r === 0 ? 0 : monthly * 12 * ((n * Math.pow(1 + r, n - 1) * r - (rn - 1)) / (r * r)))
    const delta = (fv - target) / (dfv || 1)
    r -= delta
    if (Math.abs(delta) < 1e-8) break
  }
  return Math.max(0, Math.round(r * 1000) / 10)
}

interface Suggestion {
  recommendation: string
  portfolio: { ticker: string; weight: number; rationale: string }[]
}

export default function GoalModeler() {
  const [params, setParams] = useState({ initial: 10000, monthly: 500, years: 15, target: 500000 })
  const [loading, setLoading] = useState(false)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reqReturn = solveRequiredReturn(params.initial, params.monthly, params.years, params.target)

  const riskFromReturn = () => {
    if (reqReturn <= 4) return { risk: '-5% (Muy bajo)', label: 'Conservador' }
    if (reqReturn <= 7) return { risk: '-15% (Bajo-Medio)', label: 'Moderado' }
    if (reqReturn <= 12) return { risk: '-30% (Moderado)', label: 'Agresivo' }
    return { risk: '-50% (Agresivo)', label: 'Muy Agresivo' }
  }

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    setSuggestion(null)
    const { risk, label } = riskFromReturn()
    try {
      const res = await fetch(`${API_URL}/api/v1/agent/profile-suggestion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose: `Alcanzar $${params.target.toLocaleString()} en ${params.years} años`,
          horizon: `${params.years} años`,
          risk: `${risk} — perfil ${label}`,
          geo: 'Global / Diversificada',
          capital: String(params.initial),
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSuggestion(await res.json())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%', background: 'var(--background)', padding: '0.75rem',
    color: 'white', border: '1px solid var(--border)', borderRadius: '0.5rem',
  }

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Target size={24} style={{ color: 'var(--primary)' }} />
        <h3 style={{ margin: 0 }}>Modelo de Objetivos Cuantitativos</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Proyecta tu patrimonio y genera una cartera ajustada al retorno requerido.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {[
            { label: 'Capital Inicial ($)', key: 'initial' as const },
            { label: 'Aportación Mensual ($)', key: 'monthly' as const },
            { label: 'Horizonte (Años)', key: 'years' as const },
            { label: 'Objetivo Final ($)', key: 'target' as const },
          ].map(({ label, key }) => (
            <div key={key}>
              <label style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block', marginBottom: '0.4rem' }}>{label}</label>
              <input
                type="number" value={params[key]}
                onChange={e => setParams({ ...params, [key]: parseFloat(e.target.value) || 0 })}
                style={inputStyle}
              />
            </div>
          ))}
        </div>

        {/* Result panel */}
        <div className="card premium-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', justifyContent: 'center', gap: '1rem' }}>
          <p className="stat-label">Retorno Anual Requerido</p>
          <p className="stat-value" style={{ color: reqReturn > 10 ? 'var(--accent)' : 'var(--secondary)' }}>
            {reqReturn}%
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
            Perfil derivado: <strong style={{ color: 'white' }}>{riskFromReturn().label}</strong>
          </p>

          {reqReturn > 15 ? (
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)', fontSize: '0.8rem' }}>
              <AlertTriangle size={14} /> Objetivo muy ambicioso. Considera ampliar el horizonte o la aportación.
            </p>
          ) : reqReturn > 10 ? (
            <p style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
              <AlertTriangle size={14} style={{ display: 'inline', marginRight: '4px' }} />
              Requiere alta exposición a renta variable.
            </p>
          ) : (
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>Objetivo alcanzable con una cartera equilibrada.</p>
          )}

          <button
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading
              ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Generando...</>
              : <>Generar Cartera <ArrowRight size={14} /></>}
          </button>
        </div>
      </div>

      {error && <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '1rem' }}>{error}</p>}

      {/* AI portfolio suggestion */}
      {suggestion && (
        <div style={{ marginTop: '2rem' }}>
          <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1rem', lineHeight: 1.6 }}>{suggestion.recommendation}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.75rem' }}>
            {suggestion.portfolio.map((item, i) => (
              <div key={i} style={{ padding: '0.75rem', background: 'var(--glass)', borderRadius: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{item.ticker}</span>
                  <span style={{ fontWeight: 600 }}>{item.weight}%</span>
                </div>
                <p style={{ fontSize: '0.7rem', color: 'var(--muted)', margin: 0, lineHeight: 1.4 }}>{item.rationale}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
