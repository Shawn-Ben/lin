import type { ReactNode } from 'react'
import { accountsConnected } from '../lib/auth.ts'
import { isAdult } from '../lib/progress.ts'
import type { PhotoMode } from '../lib/readFood.ts'
import { useStore } from '../lib/store.ts'
import { BarcodeIcon, CameraIcon, GlobeIcon, LabelIcon } from './Icons.tsx'
import './PhotoTiles.css'

type Pick = (mode: PhotoMode, file: File) => void
type Props = { onPhoto: Pick; onOnline: () => void; onBarcode?: () => void } // no barcode in the Food Bank: its numbers can't be shared

// On a phone the first two open the camera or the photo library, on a laptop the file picker
export function PhotoTiles({ onPhoto, onOnline, onBarcode }: Props) {
  const adult = isAdult(useStore().data)
  const online = accountsConnected
  return (
    <div className="photo-tiles">
      {adult && <Tile mode="food" name="Food photo" about="Estimate what’s on the plate" icon={<CameraIcon />} onPhoto={onPhoto} />}
      {adult && <Tile mode="label" name="Nutrition label" about="Read it off the package" icon={<LabelIcon />} onPhoto={onPhoto} />}
      {onBarcode && (
        <button type="button" className={online ? 'photo-tile low' : 'photo-tile wide'} onClick={onBarcode}>
          <BarcodeIcon />
          <b>Barcode</b>
          <span>Scan packaged food</span>
        </button>
      )}
      {online && (
        <button type="button" className={onBarcode ? 'photo-tile low' : 'photo-tile wide'} onClick={onOnline}>
          <GlobeIcon />
          <b>Search online</b>
          <span>Brands and dishes</span>
        </button>
      )}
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
