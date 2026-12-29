import type { ReactNode } from 'react'

// A setting that is on or off. The whole row can be tapped.
export function SwitchRow({ icon, name, about, on, disabled, onChange }: { icon: ReactNode; name: string; about: ReactNode; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="setting" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}>
      {icon}
      <b>
        {name}
        <small>{about}</small>
      </b>
      <span className="switch" aria-hidden="true" />
    </button>
  )
}
