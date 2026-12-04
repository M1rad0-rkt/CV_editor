export const uid = () => crypto.randomUUID()

export const SECTION_TYPES = {
  skills: 'Compétences (catégorie + liste)',
  entries: 'Entrées (titre, date, description)',
  text: 'Texte libre',
}

export const newItem = (type) =>
  type === 'skills'
    ? { id: uid(), label: '', value: '' }
    : { id: uid(), title: '', subtitle: '', date: '', description: '' }

export const newSection = (type, title) => ({
  id: uid(), type, title, visible: true,
  text: '', items: type === 'text' ? [] : [newItem(type)],
})

export function exampleCv() {
  const s = (type, title, patch) => ({ ...newSection(type, title), ...patch })
  const e = (title, subtitle, date, description) => ({ id: uid(), title, subtitle, date, description })
  return {
    basics: {
      name: 'Prénom NOM', headline: 'Intitulé du poste recherché', email: 'prenom.nom@example.com',
      phone: '+000 00 00 000 00', location: 'Ville, Pays', links: '', photo: '',
    },
    design: { theme: 'signature', accent: '#4f6b85', showPhoto: false, size: 10 },
    sections: [
      s('text', 'Profil', { text: 'Deux ou trois phrases : qui vous êtes, ce que vous savez faire, ce que vous cherchez.' }),
      s('skills', 'Compétences', { items: [{ id: uid(), label: 'Langages', value: 'Python, JavaScript' }] }),
      s('entries', 'Expérience professionnelle', { items: [e('Stagiaire développeur', 'Entreprise Exemple', '2025', '- Développé une application utilisée par 20 personnes')] }),
      s('entries', 'Projets', { items: [e('Nom du projet', '', '2025', 'Objectif, outils utilisés et résultat.')] }),
      s('entries', 'Formation', { items: [e('Diplôme', 'Établissement', '2022 - 2025', '')] }),
      s('text', 'Langues', { text: 'Français : courant\nAnglais : intermédiaire' }),
    ],
  }
}

export const newDoc = (title, data = exampleCv()) => ({
  id: uid(), title, data, updatedAt: new Date().toISOString(), syncedAt: null,
})

// Valide et complète un CV importé
export function normalize(raw) {
  if (!raw?.basics || !Array.isArray(raw.sections)) throw new Error('Fichier non reconnu')
  const base = exampleCv()
  const str = (v) => (typeof v === 'string' ? v : '')
  const basics = Object.fromEntries(Object.keys(base.basics).map((k) => [k, str(raw.basics[k])]))
  if (!/^data:image\/(png|jpeg);base64,/.test(basics.photo)) basics.photo = ''
  return {
    basics,
    design: { ...base.design, ...raw.design },
    sections: raw.sections.map((s) => {
      const type = SECTION_TYPES[s.type] ? s.type : 'text'
      return {
        id: s.id || uid(), type, title: str(s.title), visible: s.visible !== false, text: str(s.text),
        items: (s.items || []).map((i) => ({ ...newItem(type), ...i, id: i.id || uid() })),
      }
    }),
  }
}
