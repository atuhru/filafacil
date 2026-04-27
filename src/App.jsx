import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'

const PREFIXES = [
  { key: 'A', label: 'Geral', color: '#4f6ef7' },
  { key: 'P', label: 'Prioritário', color: '#f59e0b' },
  { key: 'E', label: 'Especial', color: '#22c55e' },
  { key: 'N', label: 'Normal', color: '#a78bfa' },
]

function padNum(n) {
  return String(n).padStart(2, '0')
}

function useQueue() {
  const [fila, setFila] = useState([])
  const [atendidas, setAtendidas] = useState([])
  const [senhaAtual, setSenhaAtual] = useState(null)
  const [contadores, setContadores] = useState({ A: 0, P: 0, E: 0, N: 0 })
  const contadoresRef = useRef({ A: 0, P: 0, E: 0, N: 0 })

  const gerarSenha = useCallback((prefixo) => {
    const novo = contadoresRef.current[prefixo] + 1
    const senha = prefixo + padNum(novo)
    setFila(f => [...f, senha])
    contadoresRef.current[prefixo] = novo
    setContadores(contadoresRef.current)
  }, [])

  const proxima = useCallback(() => {
    setFila(prev => {
      if (prev.length === 0) return prev
      const [prox, ...resto] = prev
      setSenhaAtual(atual => {
        if (atual) setAtendidas(a => a.includes(atual) ? a : [...a, atual])
        return prox
      })
      return resto
    })
  }, [])

  const reiniciar = useCallback(() => {
    setFila([])
    setAtendidas([])
    setSenhaAtual(null)
    contadoresRef.current = { A: 0, P: 0, E: 0, N: 0 }
    setContadores({ A: 0, P: 0, E: 0, N: 0 })
  }, [])

  const total = Object.values(contadores).reduce((a, b) => a + b, 0)

  return { fila, atendidas, senhaAtual, contadores, total, gerarSenha, proxima, reiniciar }
}

function useToast() {
  const [toast, setToast] = useState({ message: '', visible: false })
  const timerRef = useRef(null)
  const showToast = useCallback((msg) => {
    clearTimeout(timerRef.current)
    setToast({ message: msg, visible: true })
    timerRef.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2500)
  }, [])
  return { toast, showToast }
}

function Modal({ open, onConfirm, onCancel }) {
  if (!open) return null
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Reiniciar fila?</h3>
        <p>Todas as senhas serão zeradas e a fila começará do início. Esta ação não pode ser desfeita.</p>
        <div className="modal-btns">
          <button className="btn-modal-cancel" onClick={onCancel}>Cancelar</button>
          <button className="btn-modal-confirm" onClick={onConfirm}>Reiniciar</button>
        </div>
      </div>
    </div>
  )
}

function PainelAtendente({ queue, showToast }) {
  const [modalOpen, setModalOpen] = useState(false)
  const { fila, atendidas, senhaAtual, total, proxima, reiniciar } = queue

  const handleProxima = () => {
    if (fila.length === 0) { showToast('Nenhuma senha na fila!'); return }
    proxima()
  }

  const handleRepetir = () => {
    if (!senhaAtual) { showToast('Nenhuma senha em atendimento!'); return }
    showToast(`Repetindo chamada: ${senhaAtual}`)
  }

  const handleReiniciar = () => {
    reiniciar()
    setModalOpen(false)
    showToast('Fila reiniciada com sucesso!')
  }

  return (
    <div className="painel">
      <div className="painel-grid">
        <div className="col-left">
          <div className="card card-atual">
            <div className="card-label">Senha em atendimento</div>
            <div className="senha-big">{senhaAtual || '—'}</div>
            <div className={`senha-status ${senhaAtual ? 'ativo' : ''}`}>
              <span className="dot" />
              {senhaAtual ? 'em atendimento' : 'aguardando'}
            </div>
          </div>
          <div className="card card-actions">
            <div className="card-label">Controles</div>
            <button className="btn-proxima" onClick={handleProxima}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Próximo
            </button>
            <div className="btns-row">
              <button className="btn-sec" onClick={handleRepetir}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                Repetir
              </button>
              <button className="btn-sec btn-danger-sec" onClick={() => setModalOpen(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="1 4 1 10 7 10" />
                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                </svg>
                Reiniciar
              </button>
            </div>
          </div>
        </div>
        <div className="col-right">
          <div className="card stats-card">
            <div className="stat-item">
              <div className="stat-num sn-blue">{total}</div>
              <div className="stat-lbl">Geradas</div>
            </div>
            <div className="stat-item">
              <div className="stat-num sn-green">{atendidas.length}</div>
              <div className="stat-lbl">Atendidas</div>
            </div>
            <div className="stat-item">
              <div className="stat-num sn-amber">{fila.length}</div>
              <div className="stat-lbl">Aguardando</div>
            </div>
            <div className="stat-item">
              <div className="stat-num sn-muted">{fila[0] || '—'}</div>
              <div className="stat-lbl">Próxima</div>
            </div>
          </div>
          <div className="card card-fila">
            <div className="card-label">Fila de espera</div>
            {fila.length === 0 ? (
              <div className="fila-empty">Fila vazia</div>
            ) : (
              <div className="fila-list">
                {fila.map((s, i) => (
                  <div key={`${s}-${i}`} className={`fila-item ${i === 0 ? 'fila-prox' : ''}`}>
                    <span className="fila-senha">{s}</span>
                    <span className="fila-pos">{i === 0 ? 'Próximo' : `${i + 1}° lugar`}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <Modal open={modalOpen} onConfirm={handleReiniciar} onCancel={() => setModalOpen(false)} />
    </div>
  )
}

function TelaTv({ queue }) {
  const { fila, senhaAtual, total, atendidas } = queue
  const [clock, setClock] = useState('')
  const [animKey, setAnimKey] = useState(0)
  const prevSenha = useRef(null)

  useEffect(() => {
    if (senhaAtual !== prevSenha.current) {
      setAnimKey(k => k + 1)
      prevSenha.current = senhaAtual
    }
  }, [senhaAtual])

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setClock([now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':'))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="tv-screen">
      <div className="tv-glow" />
      <div className="tv-header">
        <div className="tv-logo">Fila<span>Fácil</span></div>
        <div className="tv-clock">{clock}</div>
      </div>
      <div className="tv-body">
        <div className="tv-main-card">
          <div className="tv-chamando">Em atendimento</div>
          <div key={animKey} className="tv-senha-anim">
            {senhaAtual || '—'}
          </div>
          <div className="tv-guiche">Guichê 01</div>
        </div>
        <div className="tv-side">
          <div>
            <div className="tv-sec-label">Próximas da fila</div>
            {fila.length === 0 ? (
              <div className="tv-empty">Fila vazia</div>
            ) : (
              fila.slice(0, 5).map((s, i) => (
                <div key={`${s}-${i}`} className={`tv-prox-item ${i === 0 ? 'tv-first' : ''}`}>
                  <span className={`tv-prox-num ${i === 0 ? 'amber' : ''}`}>{s}</span>
                  <span className="tv-prox-pos">{i === 0 ? 'Próximo' : `${i + 1}° lugar`}</span>
                </div>
              ))
            )}
          </div>
          <div className="tv-stats-grid">
            <div className="tv-stat">
              <div className="tv-sn blue">{total}</div>
              <div className="tv-sl">Geradas</div>
            </div>
            <div className="tv-stat">
              <div className="tv-sn amber">{fila.length}</div>
              <div className="tv-sl">Aguardando</div>
            </div>
          </div>
          <div>
            <div className="tv-sec-label">Senhas chamadas</div>
            {atendidas.length === 0 ? (
              <div className="tv-empty">Nenhuma</div>
            ) : (
              [...new Set(atendidas.filter(s => s !== senhaAtual))].slice(-5).reverse().map((s) => (
                <div key={s} className="tv-atendida-item">
                  <span className="tv-atendida-num">{s}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function GerarSenha({ queue, showToast }) {
  const [prefixo, setPrefixo] = useState('A')
  const [ultima, setUltima] = useState(null)
  const { gerarSenha, contadores } = queue

  const handleGerar = () => {
    const novoNum = contadores[prefixo] + 1
    const senha = prefixo + padNum(novoNum)
    gerarSenha(prefixo)
    setUltima(senha)
    showToast(`Senha ${senha} gerada!`)
  }

  return (
    <div className="gerar-page">
      <div className="gerar-inner">
        <div className="gerar-title">Nova senha</div>
        <div className="gerar-sub">Selecione o tipo de atendimento</div>
        <div className="prefix-grid">
          {PREFIXES.map(p => (
            <button
              key={p.key}
              className={`prefix-card ${prefixo === p.key ? 'selected' : ''}`}
              style={{ '--pcolor': p.color }}
              onClick={() => setPrefixo(p.key)}
            >
              <span className="prefix-letter">{p.key}</span>
              <span className="prefix-label">{p.label}</span>
              <span className="prefix-count">{padNum(contadores[p.key])}</span>
            </button>
          ))}
        </div>
        <button className="btn-gerar" onClick={handleGerar}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Gerar Senha
        </button>
        {ultima && (
          <div className="senha-gerada-box">
            <div className="sg-label">Senha gerada</div>
            <div className="sg-num">{ultima}</div>
            <div className="sg-hint">Entregue ao cliente</div>
          </div>
        )}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'painel', label: 'Atendente' },
  { id: 'tv', label: 'Tela TV' },
  { id: 'gerar', label: 'Gerar Senha' },
]

export default function App() {
  const [tab, setTab] = useState('painel')
  const queue = useQueue()
  const { toast, showToast } = useToast()

  return (
    <div className="app">
      <nav className="nav">
        <div className="logo">Fila<span>Fácil</span></div>
        {TABS.map(t => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'tab-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <main className="main">
        {tab === 'painel' && <PainelAtendente queue={queue} showToast={showToast} />}
        {tab === 'tv' && <TelaTv queue={queue} />}
        {tab === 'gerar' && <GerarSenha queue={queue} showToast={showToast} />}
      </main>
      <div className={`toast ${toast.visible ? 'toast-show' : ''}`}>{toast.message}</div>
    </div>
  )
}
