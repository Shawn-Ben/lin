import './ui.css'

// 5 x 7 dot letters. Each string is one row; "#" is a lit dot.
const GLYPHS: Record<string, string[]> = {
  '0': [' ### ', '#   #', '#   #', '#   #', '#   #', '#   #', ' ### '],
  '1': ['  #  ', ' ##  ', '  #  ', '  #  ', '  #  ', '  #  ', ' ### '],
  '2': [' ### ', '#   #', '    #', '   # ', '  #  ', ' #   ', '#####'],
  '3': [' ### ', '#   #', '    #', '  ## ', '    #', '#   #', ' ### '],
  '4': ['   # ', '  ## ', ' # # ', '#  # ', '#####', '   # ', '   # '],
  '5': ['#####', '#    ', '#### ', '    #', '    #', '#   #', ' ### '],
  '6': [' ### ', '#    ', '#    ', '#### ', '#   #', '#   #', ' ### '],
  '7': ['#####', '    #', '   # ', '   # ', '  #  ', '  #  ', '  #  '],
  '8': [' ### ', '#   #', '#   #', ' ### ', '#   #', '#   #', ' ### '],
  '9': [' ### ', '#   #', '#   #', ' ####', '    #', '    #', ' ### '],
  '.': [' ', ' ', ' ', ' ', ' ', ' ', '#'],
  ':': [' ', ' ', '#', ' ', '#', ' ', ' '],
  I: ['###', ' # ', ' # ', ' # ', ' # ', ' # ', '###'],
  L: ['#    ', '#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
  N: ['#   #', '#   #', '##  #', '# # #', '#  ##', '#   #', '#   #'],
}

// Decorative: always put the same text next to it for screen readers.
export function Dots({ text, className = '' }: { text: string; className?: string }) {
  let x = 0
  const letters = [...text].map((char, i) => {
    const rows = GLYPHS[char]
    const at = x
    x += rows[0].length + 1
    // Counted from the right, so the last digit stays the last digit when a number gets longer
    return { rows, at, id: `${text.length - i}${rows[0].length}` }
  })
  return (
    <svg className={`dots ${className}`} viewBox={`0 0 ${x - 1} 7`} aria-hidden="true">
      {letters.map(({ rows, at, id }) => (
        <g key={id} transform={`translate(${at} 0)`}>
          {rows.flatMap((row, r) =>
            [...row].map((dot, c) => (
              <circle
                key={`${r}.${c}`}
                cx={c + 0.5}
                cy={r + 0.5}
                r={0.37}
                className={dot === '#' ? 'lit' : undefined}
                style={{ transitionDelay: `${(r + c) * 14}ms` }}
              />
            )),
          )}
        </g>
      ))}
    </svg>
  )
}
