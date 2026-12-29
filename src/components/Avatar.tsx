import './Avatar.css'

type Props = { name: string; photo: string | null; size: number; lit?: boolean }

// A photo, or the first letter of the name. "lit" adds the ember ring that means a goal was reached today.
// Decorative: always put the name next to it, or label the button around it.
export function Avatar({ name, photo, size, lit = false }: Props) {
  return (
    <span className={lit ? 'avatar lit' : 'avatar'} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {photo ? <img src={photo} alt="" draggable={false} /> : ([...name][0] ?? '?').toUpperCase()}
    </span>
  )
}
