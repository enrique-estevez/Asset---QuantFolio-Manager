"use client"

import React, { useState } from 'react'
import { Cloud, Sun, Sunrise, Wind, ChevronRight, Info } from 'lucide-react'

const lazyPortfolios = [
  { 
    id: '6040', 
    name: 'Clásico 60/40', 
    icon: <Sun size={24} />, 
    description: 'El estándar de la industria. 60% Acciones, 40% Bonos.',
    allocation: [{ ticker: 'VTI', weight: 60 }, { ticker: 'BND', weight: 40 }]
  },
  { 
    id: 'allweather', 
    name: 'All Weather (Ray Dalio)', 
    icon: <Cloud size={24} />, 
    description: 'Diseñado para prosperar en cualquier entorno económico.',
    allocation: [
      { ticker: 'VTI', weight: 30 }, 
      { ticker: 'TLT', weight: 40 }, 
      { ticker: 'IEI', weight: 15 }, 
      { ticker: 'GLD', weight: 7.5 }, 
      { ticker: 'GSG', weight: 7.5 }
    ]
  },
  { 
    id: 'permanent', 
    name: 'Cartera Permanente (Harry Browne)', 
    icon: <Sunrise size={24} />, 
    description: 'Simplicidad extrema: 25% en cada clase de activo principal.',
    allocation: [
      { ticker: 'VTI', weight: 25 }, 
      { ticker: 'TLT', weight: 25 }, 
      { ticker: 'GLD', weight: 25 }, 
      { ticker: 'SHY', weight: 25 }
    ]
  },
  { 
    id: 'golden', 
    name: 'Golden Butterfly', 
    icon: <Wind size={24} />, 
    description: 'Variación de la Permanente enfocada en mayor crecimiento.',
    allocation: [
      { ticker: 'VTI', weight: 20 }, 
      { ticker: 'IJS', weight: 20 }, 
      { ticker: 'TLT', weight: 20 }, 
      { ticker: 'SHY', weight: 20 }, 
      { ticker: 'GLD', weight: 20 }
    ]
  }
]

export default function LazyPortfolios() {
  const [selectedId, setSelectedId] = useState(lazyPortfolios[1].id)
  const selected = lazyPortfolios.find(p => p.id === selectedId)!

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <h3 style={{ margin: 0 }}>Carteras "Lazy" (Predefinidas)</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Carteras clásicas de bajo mantenimiento (ej. All Season, 60/40) para inversión pasiva a largo plazo.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) 2fr', gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {lazyPortfolios.map(p => (
            <button 
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`card ${selectedId === p.id ? 'premium-card' : ''}`}
              style={{ textAlign: 'left', padding: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '1rem', border: selectedId === p.id ? '1px solid var(--primary)' : '1px solid var(--border)' }}
            >
              <div style={{ color: selectedId === p.id ? 'var(--primary)' : 'var(--muted)' }}>{p.icon}</div>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.name}</span>
            </button>
          ))}
        </div>

        <div className="card" style={{ background: 'var(--glass)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h4 style={{ margin: 0 }}>Detalle: {selected.name}</h4>
            <Info size={18} style={{ color: 'var(--muted)' }} />
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '2rem' }}>{selected.description}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {selected.allocation.map(a => (
              <div key={a.ticker} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '60px', fontWeight: 700, color: 'var(--primary)' }}>{a.ticker}</div>
                <div style={{ flex: 1, height: '8px', background: 'var(--background)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${a.weight}%`, height: '100%', background: 'var(--primary)', boxShadow: '0 0 10px var(--primary-glow)' }} />
                </div>
                <div style={{ width: '40px', textAlign: 'right', fontWeight: 600 }}>{a.weight}%</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '3rem', display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" style={{ flex: 1 }}>Elegir esta cartera</button>
            <button className="btn" style={{ flex: 1 }}>Simular Variación</button>
          </div>
        </div>
      </div>
    </div>
  )
}
