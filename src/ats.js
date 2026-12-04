const STOP = new Set(('le la les un une des de du d l et ou en au aux pour par sur dans avec sans vous nous votre notre vos nos ' +
  'est sont etre avoir qui que quoi dont ce cet cette ces son sa ses leur leurs plus moins tres ainsi comme afin chez ' +
  'poste profil mission missions entreprise recherche recherchons stage stagiaire experience competences candidat ' +
  'the and for with you our are will your from this that have has job team work ans an annee sein cadre bonne ' +
  'connaissance connaissances maitrise capacite niveau etes serez tout tous toute toutes aussi mais pas ne se il elle').split(' '))

export const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ')
const tokens = (s) => fold(s).match(/[a-z0-9][a-z0-9+#.-]*[a-z0-9+#]|[a-z]/g) || []

export function matchOffer(offer, cvText) {
  const counts = new Map()
  for (const t of tokens(offer)) {
    if ((t.length < 3 && !['c', 'r', 'ia', 'bi', 'ml', 'c#', 'go'].includes(t)) || STOP.has(t) || /^\d+$/.test(t)) continue
    counts.set(t, (counts.get(t) || 0) + 1)
  }
  const words = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([w]) => w)
  const have = new Set(tokens(cvText))
  const has = (w) => have.has(w) || have.has(w + 's') || (w.endsWith('s') && have.has(w.slice(0, -1)))
  return { found: words.filter(has), missing: words.filter((w) => !has(w)) }
}

export function audit(cv, pages, text) {
  const b = cv.basics
  const visible = cv.sections.filter((s) => s.visible)
  const titles = visible.map((s) => fold(s.title)).join(' | ')
  const body = visible.map((s) => s.text + s.items.map((i) => i.description || i.value).join('\n')).join('\n')
  const words = text.split(/\s+/).filter(Boolean).length
  const checks = [
    [/^\S+@\S+\.\S+$/.test(b.email), 15, 'Adresse e-mail valide'],
    [b.phone.replace(/\D/g, '').length >= 8, 10, 'Numéro de téléphone'],
    [!!b.name.trim() && !!b.headline.trim(), 10, 'Nom et intitulé de poste'],
    [/experience/.test(titles), 15, 'Section « Expérience » au titre standard'],
    [/formation|education/.test(titles), 10, 'Section « Formation » au titre standard'],
    [/competence|skills/.test(titles), 10, 'Section « Compétences » au titre standard'],
    [words >= 200 && words <= 900, 10, `Longueur : ${words} mots (viser 200 à 900)`],
    [pages <= 2, 10, `${pages} page(s), 2 au maximum`],
    [/\d+\s*(%|personnes|utilisateurs|documents|clients|heures|jours|projets)/i.test(body), 5, 'Au moins un résultat chiffré'],
    [!(cv.design.showPhoto && b.photo), 5, 'Sans photo (plus sûr pour les ATS)'],
  ]
  return {
    score: checks.reduce((n, [ok, w]) => n + (ok ? w : 0), 0),
    checks: checks.map(([ok, , label]) => ({ ok, label })),
  }
}
