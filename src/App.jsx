import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { useStore } from './store'
import { normalize } from './model'
import { renderCv } from './pdf/render'
import Editor from './components/Editor'
import Insights from './components/Insights'
import Auth from './components/Auth'

function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const fileName = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_') || 'CV'

export default function App() {
  const [user, setUser] = useState(null)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const store = useStore(user)
  const { doc } = store
  const [view, setView] = useState('paper')
  const [pane, setPane] = useState('edit')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const queue = useRef(Promise.resolve())
  const latest = useRef(0)

  // Un seul rendu à la fois ; les versions dépassées sont ignorées
  useEffect(() => {
    const n = ++latest.current
    const t = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        if (n !== latest.current) return
        try {
          const r = await renderCv(doc.data)
          if (n === latest.current) { setResult(r); setError('') }
        } catch (e) { console.error(e); setError(`Aperçu impossible : ${e.message}`) }
      })
    }, 500)
    return () => clearTimeout(t)
  }, [doc.data])

  async function exportPdf() {
    setExporting(true)
    try {
      const { blob } = await renderCv(doc.data)
      download(blob, `CV_${fileName(doc.data.basics.name)}.pdf`)
    } catch (e) { setError(`Export impossible : ${e.message}`) }
    setExporting(false)
  }

  async function importJson(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      store.add(file.name.replace(/\.json$/i, ''), normalize(JSON.parse(await file.text())))
    } catch (err) { alert(`Import impossible : ${err.message}`) }
  }

  if (!store.ready) return <p className="loading">Chargement…</p>

  return (
    <div className={`app show-${pane}`}>
      <header>
        <h1>CV<em>Studio</em></h1>
        <select aria-label="Version du CV" value={doc.id} onChange={(e) => store.select(e.target.value)}>
          {store.docs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
        <input aria-label="Nom de la version" className="title" value={doc.title} onChange={(e) => store.patch({ title: e.target.value })} />
        <button onClick={() => store.add(`${doc.title} (copie)`, structuredClone(doc.data))}>Dupliquer</button>
        <button onClick={() => confirm(`Supprimer « ${doc.title} » ?`) && store.remove()}>Supprimer</button>
        <label className="btn">Importer<input type="file" accept=".json,application/json" onChange={importJson} hidden /></label>
        <button onClick={() => download(new Blob([JSON.stringify(doc.data, null, 2)], { type: 'application/json' }), `${fileName(doc.title)}.json`)}>Sauvegarde JSON</button>
        <span className="status" role="status">{store.status}</span>
        <Auth user={user} />
        <button className="primary" onClick={exportPdf} disabled={exporting}>{exporting ? 'Génération…' : 'Télécharger le PDF'}</button>
      </header>

      <nav className="switch">
        <button aria-pressed={pane === 'edit'} onClick={() => setPane('edit')}>Modifier</button>
        <button aria-pressed={pane === 'view'} onClick={() => setPane('view')}>Voir</button>
      </nav>

      <main>
        <aside><Editor key={doc.id} cv={doc.data} onChange={(data) => store.patch({ data })} /></aside>
        <section className="stage">
          <div className="tabs">
            {[['paper', 'Aperçu'], ['robot', 'Vue robot'], ['ats', 'Analyse ATS']].map(([k, label]) => (
              <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{label}</button>
            ))}
          </div>
          {error && <p className="error">{error}</p>}
          {view === 'paper' && result?.images.map((src, i) => <img key={i} className="sheet" src={src} alt={`Page ${i + 1} du CV`} />)}
          {view === 'robot' && (
            <div className="robot">
              <p>Texte extrait de votre PDF : c'est ce qu'un logiciel de recrutement peut lire.</p>
              <pre>{result?.text}</pre>
            </div>
          )}
          {view === 'ats' && <Insights cv={doc.data} result={result} />}
        </section>
      </main>
    </div>
  )
}
