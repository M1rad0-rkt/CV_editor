import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { newDoc } from './model'

const keyFor = (userId) => `cvstudio:${userId || 'local'}`
const read = (userId) => {
  try { return JSON.parse(localStorage.getItem(keyFor(userId))) } catch { return null }
}
const write = (userId, state) => {
  try { localStorage.setItem(keyFor(userId), JSON.stringify(state)); return true } catch { return false }
}
const fresh = () => {
  const d = newDoc('Mon CV')
  return { docs: [d], activeId: d.id, deleted: [], pristine: d.updatedAt }
}
const isUntouched = (s) => s.docs.length === 1 && s.docs[0].updatedAt === s.pristine

// Sauvegarde locale immédiate, puis synchronisation Supabase différée
export function useStore(user) {
  const userId = user?.id || null
  const [box, setBox] = useState(() => ({ owner: null, ready: false, state: read(null) || fresh() }))
  const [status, setStatus] = useState('Enregistré sur cet appareil')
  const [retry, setRetry] = useState(0)
  const busy = useRef(false)
  const { owner, ready, state } = box

  useEffect(() => {
    let cancelled = false
    async function load() {
      const local = read(userId) || fresh()
      if (!userId) return setBox({ owner: null, ready: true, state: local })
      setBox((b) => ({ ...b, ready: false }))
      setStatus('Chargement…')
      const { data, error } = await supabase.from('cvs').select('*')
      if (cancelled) return
      if (error) {
        setStatus(`Hors ligne : ${error.message}`)
        return setBox({ owner: userId, ready: true, state: local })
      }
      const remote = data.map((r) => ({ id: r.id, title: r.title, data: r.data, updatedAt: r.updated_at, syncedAt: r.updated_at }))
      const byId = new Map(remote.filter((d) => !local.deleted.includes(d.id)).map((d) => [d.id, d]))
      for (const d of local.docs) {
        if (d.updatedAt === local.pristine) continue
        const r = byId.get(d.id)
        const dirty = d.updatedAt !== d.syncedAt
        if (r) { if (dirty && Date.parse(d.updatedAt) > Date.parse(r.updatedAt)) byId.set(d.id, { ...d, syncedAt: null }) }
        else if (dirty) byId.set(d.id, d)
      }
      // Les CV créés avant la connexion sont rattachés au compte
      const anon = read(null)
      if (anon && !isUntouched(anon)) {
        for (const d of anon.docs) if (d.updatedAt !== anon.pristine) byId.set(d.id, { ...d, syncedAt: null })
        try { localStorage.removeItem(keyFor(null)) } catch { /* stockage indisponible */ }
      }
      const docs = [...byId.values()]
      const next = docs.length
        ? { docs, activeId: byId.has(local.activeId) ? local.activeId : docs[0].id, deleted: local.deleted }
        : { ...fresh(), deleted: local.deleted }
      setStatus('Synchronisé')
      setBox({ owner: userId, ready: true, state: next })
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    if (!ready || owner !== userId) return
    const ok = write(owner, state)
    if (!owner) { setStatus(ok ? 'Enregistré sur cet appareil' : 'Stockage plein : exportez en JSON'); return }
    const dirty = state.docs.filter((d) => d.updatedAt !== d.syncedAt && d.updatedAt !== state.pristine)
    if (!dirty.length && !state.deleted.length) return
    setStatus('Modifications en attente…')
    const t = setTimeout(async () => {
      if (busy.current) return setRetry((n) => n + 1)
      busy.current = true
      let error = null
      if (state.deleted.length) ({ error } = await supabase.from('cvs').delete().in('id', state.deleted))
      if (!error && dirty.length) {
        ({ error } = await supabase.from('cvs').upsert(
          dirty.map((d) => ({ id: d.id, user_id: owner, title: d.title, data: d.data, updated_at: d.updatedAt })),
        ))
      }
      busy.current = false
      if (error) return setStatus(`Non synchronisé : ${error.message}`)
      setStatus('Synchronisé')
      const sent = new Map(dirty.map((d) => [d.id, d.updatedAt]))
      setBox((b) => b.owner !== owner ? b : {
        ...b,
        state: {
          ...b.state,
          deleted: b.state.deleted.filter((id) => !state.deleted.includes(id)),
          docs: b.state.docs.map((d) => (sent.has(d.id) ? { ...d, syncedAt: sent.get(d.id) } : d)),
        },
      })
    }, 1200)
    return () => clearTimeout(t)
  }, [box, userId, retry]) // eslint-disable-line

  const update = useCallback((fn) => setBox((b) => ({ ...b, state: fn(b.state) })), [])
  const doc = state.docs.find((d) => d.id === state.activeId) || state.docs[0]

  return {
    ready, status, docs: state.docs, doc,
    select: (id) => update((s) => ({ ...s, activeId: id })),
    patch: (changes) => update((s) => ({
      ...s, docs: s.docs.map((d) => (d.id === doc.id ? { ...d, ...changes, updatedAt: new Date().toISOString() } : d)),
    })),
    add: (title, data) => {
      const d = newDoc(title, data)
      update((s) => ({ ...s, docs: [...s.docs, d], activeId: d.id }))
    },
    remove: () => update((s) => {
      const docs = s.docs.filter((d) => d.id !== doc.id)
      const deleted = [...s.deleted, doc.id]
      return docs.length ? { ...s, docs, activeId: docs[0].id, deleted } : { ...fresh(), deleted }
    }),
  }
}
