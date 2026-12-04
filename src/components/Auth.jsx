import { useState } from 'react'
import { supabase } from '../supabase'

export default function Auth({ user }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')

  if (!supabase) return <span className="hint">Mode local</span>
  if (user) return <button onClick={() => supabase.auth.signOut()} title={user.email}>Se déconnecter</button>

  async function submit(signup) {
    setMsg('…')
    const creds = { email, password }
    const { data, error } = signup
      ? await supabase.auth.signUp({ ...creds, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword(creds)
    setMsg(error ? error.message : signup && !data.session ? 'Vérifiez votre boîte mail pour confirmer.' : '')
  }

  return (
    <div className="auth">
      <button onClick={() => setOpen(!open)}>Se connecter</button>
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); submit(false) }}>
          <input type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" required minLength={8} placeholder="Mot de passe (8 caractères min.)" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="primary">Connexion</button>
          <button type="button" onClick={(e) => e.target.form.reportValidity() && submit(true)}>Créer un compte</button>
          {msg && <p>{msg}</p>}
        </form>
      )}
    </div>
  )
}
