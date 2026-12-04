import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import CvDocument from './CvDocument'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

// Génère le PDF, puis le relit : aperçu en images + texte tel qu'un robot l'extrait
export async function renderCv(cv) {
  const blob = await pdf(createElement(CvDocument, { cv })).toBlob()
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
  const doc = await task.promise
  const images = []
  let text = ''
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise
    images.push(canvas.toDataURL('image/png'))
    const content = await page.getTextContent()
    text += content.items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('') + '\n'
  }
  await task.destroy()
  return { blob, images, text }
}
