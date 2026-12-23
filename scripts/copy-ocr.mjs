// Copies the text-recognition files into the site, so card photos are read on the
// device and nothing is fetched from (or sent to) another service.
import { copyFileSync, mkdirSync } from 'node:fs'

const out = 'public/ocr'
mkdirSync(out, { recursive: true })
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', `${out}/worker.min.js`)
for (const build of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) {
  const file = `tesseract-core-${build}.wasm.js`
  copyFileSync(`node_modules/tesseract.js-core/${file}`, `${out}/${file}`)
}
copyFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', `${out}/eng.traineddata.gz`)
