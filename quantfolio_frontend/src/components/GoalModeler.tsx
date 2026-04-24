"use client"

import React, { useState } from 'react'
import { Target, TrendingUp, ArrowRight, Info, AlertTriangle } from 'lucide-react'

export default function GoalModeler() {
  const [params, setParams] = useState({
    initial: 10000,
    monthly: 500,
    years: 15,
    target: 500000
  })

  const calculateRequiredReturn = () => {
    // Simplified FV of annuity with initial sum: FV = PV(1+r)^n + PMT[((1+r)^n - 1)/r]
    // We solve for r numerically or use an approximation for the demo
    const totalInvested = params.initial + (params.monthly * 12 * params.years)
    const multiplier = params.target / totalInvested
    
    if (multiplier <= 1.2) return 3
    if (multiplier <= 2) return 7
    if (multiplier <= 4) return 12
    return 18
  }

  const reqReturn = calculateRequiredReturn()

  return (
    <div className="card" style={{ maxWidth: '900px', margin: '2rem auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Target size={24} className="text-primary" />
        <h3 style={{ margin: 0 }}>Modelo de Objetivos Cuantitativos</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Proyecta tu patrimonio futuro basado en objetivos concretos, aportaciones y rendimientos esperados.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label className="stat-label">Capital Inicial ($)</label>
            <input 
              type="number" value={params.initial}
              onChange={(e) => setParams({ ...params, initial: parseFloat(e.target.value) })}
              className="card" style={{ width: '100%', background: 'var(--background)', padding: '0.75rem', color: 'white' }}
            />
          </div>
          <div>
            <label className="stat-label">Aportación Mensual ($)</label>
            <input 
              type="number" value={params.monthly}
              onChange={(e) => setParams({ ...params, monthly: parseFloat(e.target.value) })}
              className="card" style={{ width: '100%', background: 'var(--background)', padding: '0.75rem', color: 'white' }}
            />
          </div>
          <div>
            <label className="stat-label">Horizonte (Años)</label>
            <input 
              type="number" value={params.years}
              onChange={(e) => setParams({ ...params, years: parseFloat(e.target.value) })}
              className="card" style={{ width: '100%', background: 'var(--background)', padding: '0.75rem', color: 'white' }}
            />
          </div>
          <div>
            <label className="stat-label">Objetivo Final ($)</label>
            <input 
              type="number" value={params.target}
              onChange={(e) => setParams({ ...params, target: parseFloat(e.target.value) })}
              className="card" style={{ width: '100%', background: 'var(--background)', padding: '0.75rem', color: 'white' }}
            />
          </div>
        </div>

        <div className="card premium-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <p className="stat-label">Retorno Anual Requerido</p>
          <p className="stat-value" style={{ color: reqReturn > 10 ? 'var(--accent)' : 'var(--secondary)' }}>
            {reqReturn}%
          </p>
          
          <div style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--muted)' }}>
            {reqReturn > 10 ? (
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)' }}>
                <AlertTriangle size={16} /> Objetivo ambicioso. Requiere alta exposición a riesgo.
              </p>
            ) : (
              <p>Objetivo realista con una cartera equilibrada.</p>
            )}
          </div>

          <button className="btn btn-primary" style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Generar Cartera para este Objetivo <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
