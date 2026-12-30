// Dark, light or automatic, and the look from the theme maker. This runs before the page shows, so it never flashes the wrong colors first.
// Settings saves both on this device (src/lib/theme.ts and src/looks/look.ts). Lin's own colors are in src/index.css.
{
  const root = document.documentElement
  const phone = matchMedia('(prefers-color-scheme: light)')
  const colors = document.head.appendChild(document.createElement('style'))
  const paint = () => {
    const choice = localStorage.getItem('lin.theme')
    const theme = choice === 'light' || (choice === 'auto' && phone.matches) ? 'light' : 'dark'
    root.dataset.theme = theme
    let look = {}
    try {
      look = JSON.parse(localStorage.getItem('lin.look')) ?? {}
    } catch {
      // unreadable: Lin's own look
    }
    const mark = (name, value, normal) => {
      if (value && value !== normal) root.dataset[name] = value
      else delete root.dataset[name]
    }
    mark('style', look.style, 'lin')
    mark('face', look.face, 'lin')
    mark('bg', look.bg && look.bg.replace(/-.*/, ''), 'none')
    if (colors.textContent !== (look.css ?? '')) colors.textContent = look.css ?? ''
    document.querySelector('meta[name=theme-color]').content = (look.page ?? ['#efedeb', '#000000'])[theme === 'light' ? 0 : 1] // --bg
  }
  paint()
  phone.addEventListener('change', paint) // the phone switched, for example at sunset
  addEventListener('storage', paint) // chosen in another tab
  addEventListener('lin-theme', paint) // chosen here
  addEventListener('lin-look', paint)
}
