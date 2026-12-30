import { useEffect, useRef } from 'react'
import { useLight } from '../lib/theme.ts'
import { useLook, usePlay } from './look.ts'
import type { Picture as Shown } from './picture.ts'
import { usePicture } from './picture.ts'
import './backdrop.css'

// Whatever plays behind the pages
export function Backdrop() {
  const { bg, color } = useLook()
  if (bg === 'none') return null
  return <div className="backdrop">{bg === 'photo' ? <MyPicture /> : <Drawn bg={bg} color={color} />}</div>
}

// One drawn background, filling the element around it. A small one is a still, for the tiles.
export function Drawn({ bg, color, small }: { bg: string; color: string; small?: boolean }) {
  const light = useLight()
  const play = usePlay()
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    import('./scenes/draw.ts').then(
      ({ drawBackground }) => {
        if (!gone && host.current) stop = drawBackground(host.current, bg, { color, dark: !light, small })
      },
      () => {}, // offline before it was ever fetched: the plain page color stays
    )
    return () => {
      gone = true
      stop?.()
    }
  }, [bg, color, light, small, play])
  return <div ref={host} className="drawn" aria-hidden="true" />
}

export function MyPicture() {
  const picture = usePicture()
  return picture && <PictureView picture={picture} />
}
export function PictureView({ picture: { url, whole, zoom, x, y, dim } }: { picture: Shown }) {
  return (
    <div className="picture" aria-hidden="true">
      {whole && <img className="around" src={url} alt="" />}
      <img src={url} alt="" draggable={false} style={whole ? { objectFit: 'contain' } : { objectPosition: `${x}% ${y}%`, scale: String(zoom), transformOrigin: `${x}% ${y}%` }} />
      <span style={{ opacity: dim }} />
    </div>
  )
}
