import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { readCode } from './barcode.ts'

// Finds the barcode in a picture, on the phone itself. Loaded only when someone scans, because it is about 1 MB.
prepareZXingModule({ overrides: { locateFile: (path: string, folder: string) => (path.endsWith('.wasm') ? wasm : folder + path) } })

export async function findCode(picture: ImageData | Blob): Promise<string | null> {
  const [found] = await readBarcodes(picture, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 })
  if (!found?.isValid) return null
  return readCode(found.text, found.format === 'UPCE' && found.text.length === 8)
}
