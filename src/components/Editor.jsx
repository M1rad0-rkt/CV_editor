import { SECTION_TYPES, newItem, newSection } from '../model'

const Field = ({ label, value, onChange, area, rows = 3, ...rest }) => (
  <label className="field">
    <span>{label}</span>
    {area
      ? <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      : <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} />}
  </label>
)

const move = (list, i, d) => {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const copy = [...list]
  ;[copy[i], copy[j]] = [copy[j], copy[i]]
  return copy
}

const Tools = ({ onUp, onDown, onDelete, what }) => (
  <div className="tools">
    <button onClick={onUp} aria-label={`Monter ${what}`}>↑</button>
    <button onClick={onDown} aria-label={`Descendre ${what}`}>↓</button>
    <button onClick={() => confirm(`Supprimer ${what} ?`) && onDelete()} aria-label={`Supprimer ${what}`}>✕</button>
  </div>
)

// Réduit la photo avant stockage
function readPhoto(file, done) {
  const img = new Image()
  const url = URL.createObjectURL(file)
  img.onload = () => {
    const k = Math.min(1, 400 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = img.width * k
    c.height = img.height * k
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    done(c.toDataURL('image/jpeg', 0.85))
  }
  img.onerror = () => alert('Image illisible')
  img.src = url
}

export default function Editor({ cv, onChange }) {
  const { basics, design, sections } = cv
  const setB = (k) => (v) => onChange({ ...cv, basics: { ...basics, [k]: v } })
  const setD = (k, v) => onChange({ ...cv, design: { ...design, [k]: v } })
  const setSections = (next) => onChange({ ...cv, sections: next })
  const setS = (id, patch) => setSections(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  return (
    <div className="editor">
      <details open>
        <summary>Identité</summary>
        <Field label="Nom complet" value={basics.name} onChange={setB('name')} />
        <Field label="Intitulé" value={basics.headline} onChange={setB('headline')} />
        <Field label="E-mail" type="email" value={basics.email} onChange={setB('email')} />
        <Field label="Téléphone" value={basics.phone} onChange={setB('phone')} />
        <Field label="Adresse / ville" value={basics.location} onChange={setB('location')} />
        <Field label="Liens (GitHub, LinkedIn, portfolio)" value={basics.links} onChange={setB('links')} />
        <label className="field">
          <span>Photo (facultative)</span>
          <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && readPhoto(e.target.files[0], setB('photo'))} />
        </label>
        {basics.photo && <button onClick={() => setB('photo')('')}>Retirer la photo</button>}
      </details>

      <details>
        <summary>Style</summary>
        <label className="field">
          <span>Modèle</span>
          <select value={design.theme} onChange={(e) => setD('theme', e.target.value)}>
            <option value="signature">Signature (bandeau)</option>
            <option value="epure">Épuré</option>
            <option value="academique">Académique (serif)</option>
          </select>
        </label>
        <label className="field"><span>Couleur</span>
          <input type="color" value={design.accent} onChange={(e) => setD('accent', e.target.value)} />
        </label>
        <label className="field"><span>Taille du texte : {design.size} pt</span>
          <input type="range" min="9" max="12" step="0.5" value={design.size} onChange={(e) => setD('size', Number(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={design.showPhoto} onChange={(e) => setD('showPhoto', e.target.checked)} />
          Afficher la photo dans le PDF
        </label>
      </details>

      {sections.map((s, si) => (
        <details key={s.id}>
          <summary className={s.visible ? '' : 'off'}>{s.title || 'Sans titre'}</summary>
          <Tools what="la section" onUp={() => setSections(move(sections, si, -1))}
            onDown={() => setSections(move(sections, si, 1))} onDelete={() => setSections(sections.filter((x) => x.id !== s.id))} />
          <label className="check">
            <input type="checkbox" checked={s.visible} onChange={(e) => setS(s.id, { visible: e.target.checked })} />
            Inclure dans le CV
          </label>
          <Field label="Titre de la section" value={s.title} onChange={(v) => setS(s.id, { title: v })} />
          {s.type === 'text' && <Field area rows={5} label="Contenu" value={s.text} onChange={(v) => setS(s.id, { text: v })} />}
          {s.type !== 'text' && s.items.map((it, ii) => {
            const set = (k) => (v) => setS(s.id, { items: s.items.map((x) => (x.id === it.id ? { ...x, [k]: v } : x)) })
            return (
              <div className="card" key={it.id}>
                <Tools what="l'élément" onUp={() => setS(s.id, { items: move(s.items, ii, -1) })}
                  onDown={() => setS(s.id, { items: move(s.items, ii, 1) })}
                  onDelete={() => setS(s.id, { items: s.items.filter((x) => x.id !== it.id) })} />
                {s.type === 'skills' ? (
                  <>
                    <Field label="Catégorie" value={it.label} onChange={set('label')} />
                    <Field area rows={2} label="Compétences" value={it.value} onChange={set('value')} />
                  </>
                ) : (
                  <>
                    <Field label="Titre / poste / diplôme" value={it.title} onChange={set('title')} />
                    <Field label="Organisation" value={it.subtitle} onChange={set('subtitle')} />
                    <Field label="Dates" value={it.date} onChange={set('date')} />
                    <Field area label="Description" value={it.description} onChange={set('description')} />
                  </>
                )}
              </div>
            )
          })}
          {s.type !== 'text' && <button onClick={() => setS(s.id, { items: [...s.items, newItem(s.type)] })}>+ Ajouter un élément</button>}
        </details>
      ))}

      <div className="add">
        {Object.entries(SECTION_TYPES).map(([type, label]) => (
          <button key={type} onClick={() => setSections([...sections, newSection(type, 'Nouvelle section')])}>+ {label}</button>
        ))}
      </div>
    </div>
  )
}
