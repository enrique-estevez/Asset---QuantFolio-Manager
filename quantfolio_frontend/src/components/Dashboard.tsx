"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { 
  TrendingUp, 
  TrendingDown, 
  Globe, 
  Clock, 
  Zap, 
  Search, 
  Bell, 
  ChevronUp, 
  ChevronDown,
  Activity,
  BarChart3,
  Newspaper,
  Camera,
  Upload,
  X,
  Loader2,
  BrainCircuit,
  LineChart
} from 'lucide-react'
import dynamic from 'next/dynamic'

// Dynamically import ApexCharts with no SSR
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

const ACCENTURE_LOGO = (
  <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'white', fontWeight: 600, fontSize: '1.25rem', fontFamily: '"Inter", sans-serif' }}>
    <span>accenture</span>
    <span style={{ color: '#A100FF', fontSize: '1.5rem', fontWeight: 900, lineHeight: 1 }}>&gt;</span>
  </div>
)

const marketData = [
  { symbol: 'ES1!', name: 'S&P 500 Fut', price: '5,124.50', change: '+0.45%', up: true },
  { symbol: 'NQ1!', name: 'Nasdaq 100 Fut', price: '18,245.25', change: '+0.82%', up: true },
  { symbol: 'YM1!', name: 'Dow Fut', price: '39,120.00', change: '-0.12%', up: false },
  { symbol: 'BTC/USD', name: 'Bitcoin', price: '68,432.10', change: '+2.15%', up: true },
  { symbol: 'EUR/USD', name: 'Euro/Dollar', price: '1.0892', change: '-0.05%', up: false },
  { symbol: 'GC1!', name: 'Gold Fut', price: '2,175.40', change: '+0.18%', up: true },
]

export default function Dashboard() {
  // Fix hydration: Initialize with null, set in useEffect
  const [time, setTime] = useState<Date | null>(null)
  const [isOcrOpen, setIsOcrOpen] = useState(false)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [ocrResult, setOcrResult] = useState<{positions: any[], confidence: number} | null>(null)

  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileResult, setProfileResult] = useState<any>(null)

  const [backtestLoading, setBacktestLoading] = useState(false)
  const [backtestResult, setBacktestResult] = useState<any>(null)
  
  useEffect(() => {
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleProfileSuggestion = async () => {
    setProfileLoading(true)
    try {
      const res = await fetch('http://localhost:8000/api/v1/agent/profile-suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose: "Crecimiento agresivo",
          horizon: "10 años",
          risk: "Alto (Agresivo)",
          geo: "Global",
          capital: "100000"
        })
      })
      if (res.ok) {
        setProfileResult(await res.json())
      }
    } catch(err) {} finally { setProfileLoading(false) }
  }

  const runBacktest = async (positions: any[]) => {
    setBacktestLoading(true)
    try {
      const res = await fetch('http://localhost:8000/api/v1/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initial_capital: 100000,
          items: positions
        })
      })
      if (res.ok) {
        setBacktestResult(await res.json())
      }
    } catch(err) {} finally { setBacktestLoading(false) }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return
    const formData = new FormData()
    
    Array.from(e.target.files).forEach((file) => {
      formData.append('files', file)
    })
    
    setOcrLoading(true)
    try {
      const res = await fetch('http://localhost:8000/api/v1/scanner/upload', {
        method: 'POST',
        body: formData,
      })
      if (res.ok) {
        const data = await res.json()
        setOcrResult(data)
      } else {
        console.error("OCR API error", await res.text())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setOcrLoading(false)
    }
  }

  // Memoize options
  const mainChartOptions: any = useMemo(() => ({
    chart: { 
      type: 'area', 
      toolbar: { show: false }, 
      background: 'transparent',
      animations: { enabled: true, easing: 'easeinout', speed: 800 }
    },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.45,
        opacityTo: 0.05,
        stops: [20, 100, 100, 100]
      }
    },
    colors: ['#6366f1'],
    xaxis: {
      type: 'datetime',
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      labels: { 
        style: { colors: '#71717a', fontSize: '10px' },
        formatter: (v: number) => typeof v === 'number' ? `$${v.toFixed(2)}` : '' 
      },
      side: 'right'
    },
    grid: { borderColor: '#1f2937', strokeDashArray: 2 },
    theme: { mode: 'dark' },
    tooltip: { 
      theme: 'dark', 
      x: { format: 'dd MMM yyyy' },
      y: { formatter: (v: number) => typeof v === 'number' ? `$${v.toFixed(2)}` : '' }
    }
  }), [])

  // Memoize series with stable realistic mock data ending exactly at $1,245,842.00
  const mainChartSeries = useMemo(() => {
    const baseTime = new Date().getTime()
    
    // Simple deterministic pseudo-random generator
    const pseudoRandom = (seed: number) => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };

    const targetFinalValue = 1245842.00;
    const data = [];
    const days = 90;
    
    // First, generate the returns
    const returns = [];
    for (let i = 0; i < days; i++) {
      // Annual drift ~15%, daily ~ 15%/252 = ~0.0006
      // Volatility ~16% annual, daily ~ 16%/sqrt(252) = ~0.01
      const u1 = pseudoRandom(i * 2 + 1) || 0.001;
      const u2 = pseudoRandom(i * 2 + 2);
      // Box-Muller transform
      const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      const dailyReturn = 0.0006 + 0.01 * z0;
      returns.push(dailyReturn);
    }

    // Build path forwards starting from 1.0
    let path = [1.0];
    for (let i = 0; i < days - 1; i++) {
        path.push(path[i] * (1 + returns[i]));
    }
    
    // Scale the whole path so its final value is exactly targetFinalValue
    const finalPathValue = path[path.length - 1];
    const scaleFactor = targetFinalValue / finalPathValue;

    for (let i = 0; i < days; i++) {
      const x = baseTime - (days - 1 - i) * 24 * 60 * 60 * 1000;
      data.push({
        x: x,
        y: parseFloat((path[i] * scaleFactor).toFixed(2))
      });
    }

    return [{
      name: 'Portfolio Alpha',
      data: data
    }]
  }, [])

  return (
    <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%', overflow: 'hidden' }}>
      
      {/* Bloomberg Ticker Bar */}
      <div style={{ 
        background: '#000', 
        border: '1px solid #1f2937', 
        padding: '0.5rem 1rem', 
        display: 'flex', 
        alignItems: 'center', 
        gap: '2rem',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        fontSize: '0.75rem',
        fontFamily: 'monospace',
        position: 'relative'
      }}>
        {/* Usar la nueva clase de globals.css */}
        <div className="ticker-animate">
          {[...marketData, ...marketData, ...marketData].map((m, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: '#fff', fontWeight: 700 }}>{m.symbol}</span>
              <span style={{ color: '#9ca3af' }}>{m.price}</span>
              <span style={{ color: m.up ? '#10b981' : '#ef4444', display: 'flex', alignItems: 'center' }}>
                {m.up ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {m.change}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid Layout */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 300px', 
        gridTemplateRows: 'auto 1fr auto',
        gap: '1rem',
        flex: 1
      }}>
        
        {/* Header Section */}
        <div style={{ 
          gridColumn: 'span 2', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'flex-start',
          padding: '0.5rem 0'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '0.25rem' }}>
              <Zap size={16} fill="currentColor" />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Terminal Live</span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Quantfolio Intelligence</h1>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Visión general de activos, rendimiento diario y acceso rápido a herramientas de IA.</p>
          </div>
          
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
            <div className="accenture-logo">
              {ACCENTURE_LOGO}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--muted)', fontSize: '0.8125rem' }}>
              <button 
                onClick={() => { setIsProfileOpen(true); handleProfileSuggestion(); }}
                style={{ 
                  background: 'transparent', border: '1px solid #10b981', color: '#10b981', 
                  padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <BrainCircuit size={14} /> AI Advisor
              </button>
              <button 
                onClick={() => setIsOcrOpen(true)}
                style={{ 
                  background: 'transparent', border: '1px solid #334155', color: '#fff', 
                  padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px',
                  cursor: 'pointer'
                }}
              >
                <Camera size={14} /> Scan Portfolio
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Clock size={14} />
                {time ? time.toLocaleTimeString() : '--:--:--'} (NY)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Activity size={14} />
                Network Stable
              </div>
            </div>
          </div>
        </div>

        {/* Central Chart Area */}
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', background: '#000', border: '1px solid #1f2937' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1.5rem' }}>
              <div>
                <p className="stat-label" style={{ fontSize: '0.65rem' }}>Total Assets</p>
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>$1,245,842.00</h3>
              </div>
              <div>
                <p className="stat-label" style={{ fontSize: '0.65rem' }}>P&L Day</p>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#10b981' }}>+$12,450.20</h3>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {['1D', '1W', '1M', '1Y', 'ALL'].map(p => (
                <button key={p} className="btn" style={{ padding: '0.25rem 0.6rem', fontSize: '0.7rem' }}>{p}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minHeight: '300px' }}>
            <Chart options={mainChartOptions} series={mainChartSeries} type="area" height="100%" />
          </div>
        </div>

        {/* Right Sidebar - Insights & News */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card" style={{ padding: '1rem', background: '#000', border: '1px solid #1f2937' }}>
            <h4 style={{ fontSize: '0.8125rem', textTransform: 'uppercase', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Newspaper size={14} /> Global Headlines
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                { time: '12m', text: 'Fed Signals Resilience in Labor Market, Stocks Rally' },
                { time: '45m', text: 'Tech Sector Inflow Reaches Multi-Year High on AI Demand' },
                { time: '1h', text: 'Accenture Cloud Services Expansion Boosts Outlook' }
              ].map((n, i) => (
                <div key={i} style={{ fontSize: '0.75rem', borderBottom: '1px solid #1f2937', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{n.time}</span> • {n.text}
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '1rem', background: 'linear-gradient(135deg, #000, #0a0a0c)', border: '1px solid #1f2937' }}>
            <h4 style={{ fontSize: '0.8125rem', textTransform: 'uppercase', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <BarChart3 size={14} /> Risk Matrix
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { label: 'Volatility (VIX)', val: '14.2', status: 'Low' },
                { label: 'Sharpe Ratio', val: '2.1', status: 'High' },
                { label: 'Beta vs SPY', val: '0.85', status: 'Neutral' }
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span style={{ color: '#9ca3af' }}>{r.label}</span>
                  <span style={{ fontWeight: 700 }}>{r.val} <span style={{ color: r.status === 'High' ? '#10b981' : '#9ca3af', fontSize: '0.65rem' }}>({r.status})</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Bar Metrics */}
        <div style={{ 
          gridColumn: 'span 2', 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, 1fr)', 
          gap: '1rem',
          marginTop: '0.5rem'
        }}>
          {[
            { label: 'Market Sentiment', val: 'BULLISH', icon: <TrendingUp size={14} />, color: '#10b981' },
            { label: 'Active Alerts', val: '02 CRITICAL', icon: <Bell size={14} />, color: '#ef4444' },
            { label: 'Global Exposure', val: '65% US / 35% EU', icon: <Globe size={14} />, color: 'var(--primary)' },
            { label: 'AI Confidence', val: 'HIGH (92%)', icon: <Search size={14} />, color: '#f59e0b' }
          ].map((m, i) => (
            <div key={i} className="card" style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem', background: '#000', border: '1px solid #334155' }}>
              <div style={{ color: m.color }}>{m.icon}</div>
              <div>
                <p style={{ fontSize: '0.6rem', color: '#9ca3af', textTransform: 'uppercase', margin: 0 }}>{m.label}</p>
                <p style={{ fontSize: '0.75rem', fontWeight: 800, margin: 0 }}>{m.val}</p>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* OCR Modal */}
      {isOcrOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.8)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(5px)'
        }}>
          <div className="card" style={{ background: '#0a0a0c', border: '1px solid #334155', width: '500px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Camera size={18} color="var(--primary)" /> Portfolio OCR Scanner
              </h3>
              <button onClick={() => setIsOcrOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            
            <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Upload one or multiple screenshots of your portfolio from any broker to automatically extract your current positions and weights using <strong>Gemma 3 Vision</strong>.</p>
            
            <div style={{
              border: '2px dashed #334155', borderRadius: '8px', padding: '2rem', textAlign: 'center',
              cursor: 'pointer', position: 'relative'
            }}>
              <input type="file" accept="image/*" multiple onChange={handleFileUpload} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} disabled={ocrLoading} />
              {ocrLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)' }}>
                  <Loader2 size={32} className="animate-spin-custom" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Analyzing Images with Gemma 3 Vision...</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: '#9ca3af' }}>
                  <Upload size={32} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Click or Drag Images Here</span>
                </div>
              )}
            </div>

            {ocrResult && (
              <div style={{ marginTop: '1rem' }}>
                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.5rem' }}>Extracted Result</h4>
                <div style={{ background: '#000', border: '1px solid #1f2937', padding: '0.5rem', maxHeight: '150px', overflowY: 'auto' }}>
                  {ocrResult.positions.map((p, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', borderBottom: '1px solid #1f2937', padding: '0.25rem' }}>
                      <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{p.ticker}</span>
                      <span>{p.weight}%</span>
                    </div>
                  ))}
                  {ocrResult.positions.length === 0 && <span style={{ fontSize: '0.8rem', color: '#ef4444' }}>No positions found.</span>}
                </div>
                
                {ocrResult.positions.length > 0 && (
                  <button 
                    onClick={() => runBacktest(ocrResult.positions)}
                    disabled={backtestLoading}
                    style={{ 
                      marginTop: '1rem', width: '100%', background: 'var(--primary)', color: '#fff', border: 'none', 
                      padding: '0.75rem', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '0.5rem'
                    }}
                  >
                    {backtestLoading ? <Loader2 size={16} className="animate-spin-custom" /> : <LineChart size={16} />}
                    Run Backtest on Extracted Portfolio
                  </button>
                )}

                {backtestResult && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', color: '#10b981', fontSize: '0.8rem' }}>
                    <strong>Backtest Complete!</strong>
                    <p style={{ margin: '0.5rem 0 0 0' }}>Final Value: ${backtestResult.final_value?.toLocaleString() ?? "N/A"}</p>
                    <p style={{ margin: '0' }}>Total Return: {backtestResult.total_return?.toFixed(2) ?? "N/A"}%</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* AI Profile Advisor Modal */}
      {isProfileOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(0,0,0,0.8)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(5px)'
        }}>
          <div className="card" style={{ background: '#0a0a0c', border: '1px solid #10b981', width: '500px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981' }}>
                <BrainCircuit size={18} /> AI Profile Advisor
              </h3>
              <button onClick={() => setIsProfileOpen(false)} style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            
            {profileLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem 0', color: '#10b981' }}>
                <Loader2 size={32} className="animate-spin-custom" />
                <span style={{ marginTop: '1rem', fontSize: '0.8rem' }}>Generating intelligent portfolio suggestion...</span>
              </div>
            ) : profileResult ? (
              <div>
                <p style={{ fontSize: '0.8rem', color: '#d1d5db', lineHeight: 1.5 }}>{profileResult.recommendation}</p>
                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', margin: '1rem 0 0.5rem 0' }}>Suggested Allocation</h4>
                <div style={{ background: '#000', border: '1px solid #1f2937', padding: '0.5rem' }}>
                  {profileResult.portfolio?.map((p: any, i: number) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', fontSize: '0.8rem', borderBottom: '1px solid #1f2937', padding: '0.5rem 0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                        <span style={{ color: '#10b981' }}>{p.ticker}</span>
                        <span>{p.weight}%</span>
                      </div>
                      <span style={{ color: '#9ca3af', fontSize: '0.7rem', marginTop: '0.25rem' }}>{p.rationale}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <span style={{ color: '#ef4444', fontSize: '0.8rem' }}>Failed to load profile suggestions.</span>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
