import { parseCard, type CardFields, type CardLine } from './parse-card'

const base = new URL('ocr/', document.baseURI).href

async function openReader() {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: `${base}worker.min.js`,
    corePath: base.replace(/\/$/, ''),
    langPath: base.replace(/\/$/, ''),
    // A plain worker, unlike a blob one, loads its files through the offline cache.
    workerBlobURL: false,
  })
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
  return worker
}

/** Whether the large files are already kept on this device by the service worker. */
async function isStored() {
  const urls = (await (await caches.open('card-reader')).keys()).map((r) => r.url)
  return ['eng.traineddata.gz', 'tesseract-core-'].every((file) => urls.some((url) => url.includes(file)))
}

/** Downloads the reader once, so that cards can be read later without a signal. */
export async function prepareReader() {
  if (!('serviceWorker' in navigator) || !navigator.onLine) return
  await navigator.serviceWorker.ready
  if (!navigator.serviceWorker.controller) return
  if (await isStored()) return
  const worker = await openReader()
  await worker.terminate()
}

async function toCanvas(photo: Blob) {
  const url = URL.createObjectURL(photo)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    // Phone photos are far larger than recognition needs, and slow it down.
    const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function readCard(photo: Blob): Promise<CardFields> {
  if (!navigator.onLine && !(await isStored())) throw new Error('Card reader not downloaded')
  // The recognition library never settles if its worker fails to load.
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Card reading timed out')), 60000))
  return Promise.race([recognize(photo), timeout])
}

async function recognize(photo: Blob): Promise<CardFields> {
  const canvas = await toCanvas(photo)
  const worker = await openReader()
  try {
    const { data } = await worker.recognize(canvas, { rotateAuto: true }, { blocks: true })
    const lines: CardLine[] = (data.blocks ?? [])
      .flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
      .filter((l) => l.confidence > 30)
      .map((l) => ({ text: l.text, height: l.bbox.y1 - l.bbox.y0 }))
    return parseCard(lines)
  } finally {
    await worker.terminate()
  }
}
