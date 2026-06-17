"use client"

import { useState } from 'react'
import { Send, User, ChevronLeft, Target, Calendar, BarChart3, Globe, DollarSign, Loader2, Check } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

const steps = [
  { id: 'purpose', label: 'Propósito', icon: <Target size={18} />, question: "¿Cuál es el propósito principal de tu inversión?", options: ["Generar ingresos periódicos", "Crecimiento de capital a largo plazo", "Preservación de capital", "Especulación / Trading"] },
  { id: 'horizon', label: 'Horizonte', icon: <Calendar size={18} />, question: "¿A cuántos años vista planeas mantener esta cartera?", options: ["< 3 años", "3 - 7 años", "7 - 15 años", "> 15 años"] },
  { id: 'risk', label: 'Riesgo', icon: <BarChart3 size={18} />, question: "¿Qué caída máxima porcentual tolerarías en un año?", options: ["-5% (Muy bajo)", "-15% (Bajo-Medio)", "-30% (Moderado)", "-50% (Agresivo)"] },
  { id: 'geo', label: 'Geografía', icon: <Globe size={18} />, question: "¿Tienes alguna preferencia geográfica?", options: ["Global / Diversificada", "Mercados Desarrollados (EE.UU./Europa)", "Mercados Emergentes", "Concentración en EE.UU."] },
  { id: 'capital', label: 'Capital', icon: <DollarSign size={18} />, question: "¿Cuál es el capital inicial que planeas invertir?", placeholder: "Ej. 50000" }
]

export default function InvestorProfile() {
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<any>({})
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const handleOptionSelect = (value: string) => {
    setAnswers({ ...answers, [steps[currentStep].id]: value })
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleInputChange = (value: string) => {
    setAnswers({ ...answers, [steps[currentStep].id]: value })
  }

  const handleSubmit = async () => {
    setLoading(true)
    setSaved(false)
    setSaveError(null)
    try {
      const response = await fetch(`${API_URL}/api/v1/agent/profile-suggestion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers)
      })
      if (!response.ok) throw new Error(await response.text())
      const data = await response.json()
      setResult(data)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo generar la propuesta')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePortfolio = async () => {
    if (!result?.portfolio?.length) return
    setSaving(true)
    setSaveError(null)
    try {
      const items = result.portfolio.map((p: any) => ({ ticker: p.ticker, weight: p.weight }))
      const purpose = answers.purpose ? `— ${answers.purpose}` : ''
      const res = await fetch(`${API_URL}/api/v1/portfolios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `Perfil IA ${purpose}`.trim(), items, method: 'AI_PROFILE' }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSaved(true)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar la cartera')
    } finally {
      setSaving(false)
    }
  }

  if (result) {
    return (
      <div className="card" style={{ maxWidth: '800px', margin: '2rem auto' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <User size={20} className="text-primary" /> Propuesta de Cartera IA
        </h3>
        <p style={{ margin: '1.5rem 0', lineHeight: '1.6' }}>{result.recommendation}</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
          {result.portfolio.map((item: any, idx: number) => (
            <div key={idx} className="card" style={{ background: 'var(--glass)', padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{item.ticker}</span>
                <span style={{ fontWeight: 600 }}>{item.weight}%</span>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>{item.rationale}</p>
            </div>
          ))}
        </div>
        
        {saveError && <p style={{ color: '#ef4444', fontSize: '0.8125rem', marginBottom: '1rem' }}>{saveError}</p>}

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            className="btn btn-primary"
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: saved ? 0.7 : 1 }}
            onClick={handleCreatePortfolio}
            disabled={saving || saved}
          >
            {saving
              ? <><Loader2 className="animate-spin" size={16} /> Guardando...</>
              : saved
                ? <><Check size={16} /> Cartera guardada</>
                : 'Crear esta cartera'}
          </button>
          <button className="btn" style={{ flex: 1 }} onClick={() => { setResult(null); setSaved(false); setSaveError(null) }}>Repetir Cuestionario</button>
        </div>
      </div>
    )
  }

  const step = steps[currentStep]

  return (
    <div className="card" style={{ maxWidth: '600px', margin: '2rem auto', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--primary-glow)', padding: '0.75rem', borderRadius: '0.75rem', color: 'var(--primary)' }}>
          {step.icon}
        </div>
        <div>
          <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>
            Paso {currentStep + 1} de {steps.length}: {step.label}
          </p>
            <h3 style={{ margin: 0 }}>{step.question}</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Cuestionario inteligente para definir tu perfil de riesgo y recibir sugerencias personalizadas.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {step.options ? (
          step.options.map((opt, idx) => (
            <button 
              key={idx} 
              className={`btn ${answers[step.id] === opt ? 'btn-primary' : ''}`}
              style={{ textAlign: 'left', padding: '1rem', fontSize: '0.875rem' }}
              onClick={() => handleOptionSelect(opt)}
            >
              {opt}
            </button>
          ))
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="text" 
              placeholder={step.placeholder}
              value={answers[step.id] || ''}
              onChange={(e) => handleInputChange(e.target.value)}
              style={{ flex: 1, padding: '1rem', background: 'var(--background)', border: '1px solid var(--border)', borderRadius: '0.75rem', color: 'white' }}
            />
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
            </button>
          </div>
        )}
      </div>

      {saveError && <p style={{ color: '#ef4444', fontSize: '0.8125rem', marginTop: '1rem' }}>{saveError}</p>}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2.5rem' }}>
        <button
          className="btn"
          disabled={currentStep === 0}
          onClick={() => setCurrentStep(currentStep - 1)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
        >
          <ChevronLeft size={16} /> Anterior
        </button>
        <div style={{ display: 'flex', gap: '4px' }}>
          {steps.map((_, i) => (
            <div key={i} style={{ width: '8px', height: '8px', borderRadius: '50%', background: i === currentStep ? 'var(--primary)' : 'var(--border)' }} />
          ))}
        </div>
      </div>
    </div>
  )
}
