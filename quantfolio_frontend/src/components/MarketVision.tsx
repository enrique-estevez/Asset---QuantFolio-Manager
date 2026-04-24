"use client"

import React, { useState } from 'react'
import { Globe, TrendingUp, TrendingDown, Minus, Info, Search } from 'lucide-react'

const marketSectors = [
  { name: 'Tecnología', sentiment: 0.8, change: '+1.2%', val: 'Bullish' },
  { name: 'Semiconductores', sentiment: 0.9, change: '+2.5%', val: 'Strong Bullish' },
  { name: 'Energía', sentiment: -0.2, change: '-0.5%', val: 'Neutral/Bearish' },
  { name: 'Salud', sentiment: 0.4, change: '+0.3%', val: 'Neutral' },
  { name: 'Finanzas', sentiment: 0.3, change: '+0.1%', val: 'Neutral' },
  { name: 'Consumo', sentiment: -0.4, change: '-1.2%', val: 'Bearish' }
]

export default function MarketVision() {
  const [sentiment, setSentiment] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const handleAnalize = async () => {
    setLoading(false)
    setSentiment({
      macro: "El mercado se encuentra en un régimen de expansión impulsado por el gasto en infraestructura de IA, mitigando los temores de tipos de interés altos sostenidos.",
      topTrends: ["Inferencia de IA en el edge", "Recuperación de cíclicos industriales", "Energía Nuclear para Datacenters"],
      score: 0.65
    })
  }

  return (
    <div className="card" style={{ maxWidth: '1100px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Globe size={24} className="text-primary" />
          <h3 style={{ margin: 0 }}>Visión de Mercado Global & Sentimiento</h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Monitorización en tiempo real de sentimiento del mercado, noticias globales y métricas macro.</p>
        </div>
        <button className="btn btn-primary" onClick={handleAnalize}>
          Actualizar Análisis Macro
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card premium-card" style={{ gridColumn: 'span 2' }}>
          <h4>Heatmap de Sentimiento Sectorial</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1.5rem' }}>
            {marketSectors.map(s => (
              <div 
                key={s.name} 
                style={{ 
                  padding: '1.5rem', 
                  borderRadius: '1rem', 
                  background: s.sentiment > 0.5 ? 'rgba(16, 185, 129, 0.1)' : s.sentiment < 0 ? 'rgba(239, 68, 68, 0.1)' : 'var(--glass)',
                  border: `1px solid ${s.sentiment > 0.5 ? 'var(--secondary)' : s.sentiment < 0 ? '#ef4444' : 'var(--border)'}`,
                  textAlign: 'center'
                }}
              >
                <p className="stat-label" style={{ color: 'white' }}>{s.name}</p>
                <p style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0.5rem 0' }}>{s.change}</p>
                <div style={{ fontSize: '0.75rem', color: s.sentiment > 0 ? 'var(--secondary)' : s.sentiment < 0 ? '#ef4444' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  {s.sentiment > 0 ? <TrendingUp size={14} /> : s.sentiment < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                  {s.val}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <h4>Señales IA Globales</h4>
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {["Fear & Greed: 65 (Codicia)", "Volatilidad VIX: 13.5 (Baja)", "Rendimiento 10Y: 4.2%"].map(s => (
                <div key={s} style={{ fontSize: '0.875rem', display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                  <span>{s.split(':')[0]}</span>
                  <span style={{ fontWeight: 700 }}>{s.split(':')[1]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ background: 'var(--primary-glow)', borderColor: 'var(--primary)' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Search size={18} /> Resumen Estratégico IA</h4>
            <p style={{ fontSize: '0.8125rem', marginTop: '1rem', lineHeight: '1.6' }}>
              {sentiment ? sentiment.macro : "Haz clic en 'Actualizar' para que el CIO analice el contexto macro actual."}
            </p>
            {sentiment && (
              <div style={{ marginTop: '1rem' }}>
                <p className="stat-label" style={{ color: 'white', marginBottom: '0.5rem' }}>Tendencias Emergentes:</p>
                {sentiment.topTrends.map((t: string) => (
                  <div key={t} style={{ fontSize: '0.75rem', background: 'var(--background)', padding: '0.4rem 0.6rem', borderRadius: '4px', marginBottom: '0.4rem', border: '1px solid var(--border)' }}>
                    • {t}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
