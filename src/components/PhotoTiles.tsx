import type { ReactNode } from 'react'
import { isAdult } from '../lib/progress.ts'
import type { PhotoMode } from '../lib/readFood.ts'
import { useStore } from '../lib/store.ts'
import { BarcodeIcon, CameraIcon, LabelIcon } from './Icons.tsx'
import './PhotoTiles.css'

type Pick = (mode: PhotoMode, file: File) => void

// On a phone these open the camera or the photo library, on a laptop the file picker
export function PhotoTiles({ onPhoto, onBarcode }: { onPhoto: Pick; onBarcode: () => void }) {
  const adult = isAdult(useStore().data)
  return (
    <div className="photo-tiles">
      {adult && <Tile mode="food" name="Food photo" about="Estimate what’s on the plate" icon={<CameraIcon />} onPhoto={onPhoto} />}
      {adult && <Tile mode="label" name="Nutrition label" about="Read it off the package" icon={<LabelIcon />} onPhoto={onPhoto} />}
      <button type="button" className="photo-tile wide" onClick={onBarcode}>
        <BarcodeIcon />
        <b>Barcode</b>
        <span>Scan packaged food</span>
      </button>
      {adult && <p>Photos are sent to Google to be read, so keep people and private things out of the shot.</p>}
    </div>
  )
}

function Tile({ mode, name, about, icon, onPhoto }: { mode: PhotoMode; name: string; about: string; icon: ReactNode; onPhoto: Pick }) {
  return (
    <label className="photo-tile">
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // so picking the same photo again still counts as a change
          if (file) onPhoto(mode, file)
        }}
      />
      {icon}
      <b>{name}</b>
      <span>{about}</span>
    </label>
  )
}
