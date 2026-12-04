import { Document, Page, View, Text, Image, StyleSheet, Font } from '@react-pdf/renderer'

// Pas de césure : un mot coupé n'est plus reconnu par un ATS
Font.registerHyphenationCallback((word) => [word])

// Les polices PDF standard couvrent le latin occidental uniquement
export const clean = (s = '') =>
  s.replace(/[   ]/g, ' ').replace(/[‑‐]/g, '-').replace(/→/g, '->')
    .replace(/[^\n\x20-\x7e\xa1-\xffŒœŠšŸŽž–—‘’‚“”„•…€™]/g, '')

function styles({ theme, accent, size }) {
  const serif = theme === 'academique'
  const regular = serif ? 'Times-Roman' : 'Helvetica'
  const bold = serif ? 'Times-Bold' : 'Helvetica-Bold'
  const base = serif ? size + 1 : size
  return StyleSheet.create({
    page: { paddingVertical: 36, paddingHorizontal: 44, fontFamily: regular, fontSize: base, color: '#222', lineHeight: 1.4 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6, textAlign: serif ? 'center' : 'left' },
    banner: theme === 'signature' ? { backgroundColor: accent, color: '#fff', padding: 14 } : {},
    photo: { width: 66, height: 69, objectFit: 'cover' },
    headText: { flex: 1 },
    name: { fontFamily: bold, fontSize: base * 2.1, lineHeight: 1.2 },
    headline: { fontSize: base * 1.15, marginTop: 2 },
    contact: { fontSize: base * 0.95, color: '#444', textAlign: serif ? 'center' : 'left', marginBottom: 2 },
    h2: {
      fontFamily: bold, fontSize: base * 1.1, color: accent, textTransform: 'uppercase',
      borderBottomWidth: theme === 'epure' ? 0 : 0.8, borderBottomColor: accent,
      paddingBottom: 2, marginTop: 11, marginBottom: 5, textAlign: serif ? 'center' : 'left',
    },
    item: { marginBottom: 6 },
    title: { fontFamily: bold },
    meta: { color: '#555' },
    bold: { fontFamily: bold },
    line: { marginBottom: 2 },
  })
}

function Section({ s, st }) {
  const items = s.items.filter((i) => (s.type === 'skills' ? i.label || i.value : i.title || i.description))
  if (s.type === 'text' ? !s.text.trim() : !items.length) return null
  const heading = <Text style={st.h2} minPresenceAhead={48}>{clean(s.title)}</Text>
  const entry = (i) => (
    <View key={i.id} style={st.item} wrap={false}>
      {i.title ? <Text style={st.title}>{clean(i.title)}</Text> : null}
      {i.subtitle || i.date ? <Text style={st.meta}>{clean([i.subtitle, i.date].filter(Boolean).join(' | '))}</Text> : null}
      {i.description ? <Text>{clean(i.description)}</Text> : null}
    </View>
  )
  // Le titre reste solidaire de la première entrée (pas de titre orphelin en bas de page)
  if (s.type === 'entries') {
    return (
      <View>
        <View wrap={false}>{heading}{entry(items[0])}</View>
        {items.slice(1).map(entry)}
      </View>
    )
  }
  return (
    <View>
      {heading}
      {s.type === 'text' && clean(s.text).split('\n').map((l, i) => <Text key={i} style={st.line}>{l}</Text>)}
      {s.type === 'skills' && items.map((i) => (
        <Text key={i.id} style={st.line}>
          {i.label ? <Text style={st.bold}>{clean(i.label)} : </Text> : null}{clean(i.value)}
        </Text>
      ))}
    </View>
  )
}

export default function CvDocument({ cv }) {
  const { basics: b, design } = cv
  const st = styles(design)
  const contact = [b.email, b.phone, b.location].filter(Boolean).join('  |  ')
  return (
    <Document title={clean(`CV - ${b.name}`)} author={clean(b.name)} subject={clean(b.headline)} language="fr">
      <Page size="A4" style={st.page}>
        <View style={[st.header, st.banner]}>
          {design.showPhoto && b.photo ? <Image src={b.photo} style={st.photo} /> : null}
          <View style={st.headText}>
            <Text style={st.name}>{clean(b.name)}</Text>
            <Text style={st.headline}>{clean(b.headline)}</Text>
          </View>
        </View>
        <Text style={st.contact}>{clean(contact)}</Text>
        {b.links ? <Text style={st.contact}>{clean(b.links)}</Text> : null}
        {cv.sections.filter((s) => s.visible).map((s) => <Section key={s.id} s={s} st={st} />)}
      </Page>
    </Document>
  )
}
