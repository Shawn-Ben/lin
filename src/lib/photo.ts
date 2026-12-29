export class CantOpen extends Error {}

// Opens a photo and makes it smaller if needed.
// Drawing it again also drops the hidden details phones save in it, such as where it was taken.
export async function openPhoto(file: File, longestSide: number): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const photo = new Image()
    photo.src = url
    await photo.decode()
    const by = Math.min(1, longestSide / Math.max(photo.naturalWidth, photo.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * by))
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * by))
    const pen = canvas.getContext('2d')!
    pen.fillStyle = '#fff' // behind see-through pictures
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.drawImage(photo, 0, 0, canvas.width, canvas.height)
    return canvas
  } catch {
    throw new CantOpen('This photo can’t be opened here. Try a JPEG or PNG.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

const SIDE = 320
const LONGEST_TEXT = 110_000 // the database refuses anything over 120,000

export function cutPhoto(photo: HTMLCanvasElement, from: { x: number; y: number; side: number }): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIDE
  const pen = canvas.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(photo, from.x, from.y, from.side, from.side, 0, 0, SIDE, SIDE)
  let quality = 0.86
  let text = canvas.toDataURL('image/jpeg', quality)
  while (text.length > LONGEST_TEXT && quality > 0.3) text = canvas.toDataURL('image/jpeg', (quality -= 0.12))
  return text
}
