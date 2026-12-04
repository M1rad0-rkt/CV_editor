import { useState } from 'react'
import { audit, matchOffer } from '../ats'

export default function Insights({ cv, result }) {
  const [offer, setOffer] = useState('')
  if (!result) return <p className="hint">Analyse en cours…</p>
  const { score, checks } = audit(cv, result.images.length, result.text)
  const match = offer.trim() ? matchOffer(offer, result.text) : null
  const total = match ? match.found.length + match.missing.length : 0
  return (
    <div className="insights">
      <div className="score">
        <div className="dial" style={{ '--v': score }}><strong>{score}</strong></div>
        <p>Score indicatif, calculé par des règles courantes. Chaque ATS a les siennes.</p>
      </div>
      <ul className="checks">
        {checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : 'ko'}>{c.label}</li>)}
      </ul>
      <h3>Radar d'offre</h3>
      <textarea rows={6} placeholder="Collez ici le texte d'une offre d'emploi ou de stage" value={offer} onChange={(e) => setOffer(e.target.value)} />
      {match && total > 0 && (
        <>
          <p><strong>{match.found.length} / {total}</strong> mots fréquents de l'offre sont dans votre CV.</p>
          <p className="chips">
            {match.found.map((w) => <span key={w} className="ok">{w}</span>)}
            {match.missing.map((w) => <span key={w} className="ko">{w}</span>)}
          </p>
          <p className="hint">N'ajoutez un mot manquant que s'il correspond à une compétence que vous avez réellement.</p>
        </>
      )}
    </div>
  )
}
