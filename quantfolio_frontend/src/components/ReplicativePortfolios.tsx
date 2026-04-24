"use client"

import React, { useState } from 'react'
import { Briefcase, BarChart, Users, TrendingUp, Shield, Loader2, Sparkles } from 'lucide-react'

const sectors = ["Consumo", "Energía", "Tecnología", "Salud", "Finanzas", "Industrial", "Real Estate"]
const weightingSchemes = [
  { id: 'equal', label: 'Equiponderada', icon: <Users size={16} /> },
  { id: 'mcap', label: 'Capitalización de Mercado', icon: <BarChart size={16} /> },
  { id: 'analyst', label: 'Consenso de Analistas', icon: <Sparkles size={16} /> },
  { id: 'return', label: 'Retorno Histórico (%)', icon: <TrendingUp size={16} /> },
  { id: 'vol', label: 'Inversa a la Volatilidad', icon: <Shield size={16} /> }
]

export default function ReplicativePortfolios() {
  const [config, setConfig] = useState({
    sector: 'Tecnología',
    assetCount: 10,
    weighting: 'equal'
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const handleSimulate = async () => {
    setLoading(true)
    try {
      // Mock API call for replicative scan
      await new Promise(r => setTimeout(r, 2000))
      setResult({
        summary: `Escaneo finalizado. Hemos identificado los ${config.assetCount} activos más relevantes en el sector ${config.sector} según grandes fondos institucionales.`,
        assets: [
          { ticker: 'AAPL', weight: 15, institutional_hold: '92%' },
          { ticker: 'MSFT', weight: 15, institutional_hold: '88%' },
          { ticker: 'NVDA', weight: 12, institutional_hold: '85%' },
          { ticker: 'AVGO', weight: 10, institutional_hold: '80%' },
          { ticker: 'ORCL', weight: 8, institutional_hold: '78%' }
          // ... more
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--primary-glow)', padding: '0.75rem', borderRadius: '0.75rem', color: 'var(--primary)' }}>
          <Briefcase size={24} />
        </div>
        <div>
          <h3 style={{ margin: 0 }}>Carteras Replicativas</h3>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.875rem' }}>Clona carteras de fondos institucionales y hedge funds mediante análisis de reportes 13F.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label className="stat-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Sector Objetivo</label>
            <select 
              value={config.sector}
              onChange={(e) => setConfig({ ...config, sector: e.target.value })}
              style={{ width: '100%', padding: '0.75rem', background: 'var(--background)', border: '1px solid var(--border)', borderRadius: '0.5rem', color: 'white' }}
            >
              {sectors.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="stat-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Número de Activos (Top X)</label>
            <input 
              type="range" min="5" max="30" 
              value={config.assetCount}
              onChange={(e) => setConfig({ ...config, assetCount: parseInt(e.target.value) })}
              style={{ width: '100%', marginBottom: '0.5rem' }}
            />
            <div style={{ textAlign: 'right', fontSize: '0.875rem' }}>{config.assetCount} activos</div>
          </div>

          <div>
            <label className="stat-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Criterio de Ponderación</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
              {weightingSchemes.map(scheme => (
                <button 
                  key={scheme.id}
                  className={`btn ${config.weighting === scheme.id ? 'btn-primary' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', textAlign: 'left' }}
                  onClick={() => setConfig({ ...config, weighting: scheme.id })}
                >
                  {scheme.icon} {scheme.label}
                </button>
              ))}
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ marginTop: '1rem', padding: '1rem' }} 
            onClick={handleSimulate}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : 'Escanear Fondos Institucionales'}
          </button>
        </div>

        <div className="card" style={{ background: 'var(--glass)', border: '1px dashed var(--border)' }}>
          {!result && !loading && (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', textAlign: 'center', padding: '2rem' }}>
              <TrendingUp size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p>Configura los parámetros para ver la composición institucional sugerida</p>
            </div>
          )}

          {loading && (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
              <Loader2 className="animate-spin" size={32} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
              <p>Escaneando 13F y carteras de fondos...</p>
            </div>
          )}

          {result && (
            <div style={{ padding: '0.5rem' }}>
              <h4 style={{ marginBottom: '1rem' }}>Sugerencia Institucional</h4>
              <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '1.5rem' }}>{result.summary}</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {result.assets.map((a: any) => (
                  <div key={a.ticker} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontWeight: 700 }}>{a.ticker}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--muted)', marginLeft: '0.5rem' }}>Posesión Inst: {a.institutional_hold}</span>
                    </div>
                    <span className="btn" style={{ background: 'var(--primary-glow)', borderColor: 'var(--primary)', color: 'white', fontWeight: 600 }}>{a.weight}%</span>
                  </div>
                ))}
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginTop: '2rem' }}>Guardar Cartera</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
