import type { ReactNode } from 'react'

const Line = ({ children, size = 22 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export const Plus = () => <Line><path d="M12 5v14M5 12h14" /></Line>
export const Minus = () => <Line><path d="M5 12h14" /></Line>
export const Close = () => <Line><path d="m6 6 12 12M18 6 6 18" /></Line>
export const Check = () => <Line size={18}><path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth="3" /></Line>
export const ChevronDown = () => <Line size={20}><path d="m6 9.500 6 6 6-6" /></Line>
export const ChevronRight = () => <Line size={18}><path d="m9 6 6 6-6 6" /></Line>
export const ChevronLeft = () => <Line><path d="m15 5-7 7 7 7" /></Line>
export const Target = () => <Line><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="4" /><path d="M12 12h.01" /></Line>
export const SearchIcon = () => <Line><circle cx="10.800" cy="10.800" r="6.300" /><path d="m15.600 15.600 4.400 4.400" /></Line>
export const More = () => <Solid><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></Solid>
export const ArrowUp = () => <Line><path d="M12 19V5.500M6 11l6-6 6 6" /></Line>
export const StopIcon = () => <Solid><rect x="7" y="7" width="10" height="10" rx="2.500" /></Solid>
export const Pencil = () => <Line><path d="m4.500 19.500.9-4.200L16 4.700a2 2 0 0 1 2.800 0l.5.5a2 2 0 0 1 0 2.800L8.700 18.600Z" /></Line>
export const Trash = () => <Line><path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7" /></Line>
export const Refresh = () => <Line><path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4v5h-5" /></Line>
export const Gear = () => <Line><circle cx="12" cy="12" r="3" /><path d="M10.400 3.500h3.200l.5 2.500 1.700 1 2.400-.8 1.600 2.700-1.900 1.700v2l1.900 1.700-1.600 2.700-2.400-.8-1.700 1-.5 2.500h-3.200l-.5-2.500-1.700-1-2.400.8-1.600-2.700 1.900-1.700v-2L4.200 8.900l1.600-2.700 2.400.8 1.700-1Z" /></Line>
export const Brush = () => <Line><path d="M20 4 10.500 13.500M8.500 13.200c-2.300 0-3.600 1.600-3.600 3.500 0 1.300-.6 2.100-1.600 2.600 4.300 1.600 8.200.3 8.200-3.200a2.900 2.900 0 0 0-3-2.900Z" /></Line>
export const Bell = () => <Line><path d="M6.500 10a5.500 5.500 0 0 1 11 0c0 4.500 2 6 2 6h-15s2-1.500 2-6ZM10 19.500a2.200 2.200 0 0 0 4 0" /></Line>
export const Cloud = () => <Line><path d="M7 18.500a4 4 0 0 1-.6-7.960A5.800 5.800 0 0 1 17.600 11 3.800 3.800 0 0 1 17 18.500Z" /></Line>
export const Tasks = () => <Line><path d="m4 6.500 1.500 1.500L8 5M4 13l1.500 1.500L8 11.500M4 19.500 5.500 21 8 18M12 6.500h8M12 13h8M12 19.500h8" /></Line>
export const TimerIcon = () => <Line><circle cx="12" cy="13.500" r="7.500" /><path d="M12 9.500v4l2.500 1.500M9.500 2.500h5" /></Line>
export const LockIcon = () => <Line><rect x="5" y="10.500" width="14" height="10" rx="3" /><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2" /></Line>
export const DownloadIcon = () => <Line><path d="M12 4v11M7 10.500l5 5 5-5M4.500 20h15" /></Line>
export const TableIcon = () => <Line><rect x="4" y="4.500" width="16" height="15" rx="3" /><path d="M4 10h16M4 14.800h16M10 10v9.500" /></Line>
export const Ban = () => <Line><circle cx="12" cy="12" r="8.500" /><path d="m6 6 12 12" /></Line>
export const Info = () => <Line><circle cx="12" cy="12" r="8.500" /><path d="M12 11v5M12 8h.01" /></Line>
export const Turn = () => <Line><path d="M20 12c0 2.200-3.600 4-8 4s-8-1.800-8-4 3.600-4 8-4c2.600 0 4.900.6 6.400 1.600M19 5.500v4.300h-4.300" /></Line>
export const SwapIcon = () => <Line size={20}><path d="M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19" /></Line>
export const Arrange = () => <Line><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="16" height="7" rx="2" /></Line>
export const Resize = () => <Line size={20}><path d="M14 5h5v5M10 19H5v-5M19 5l-5.5 5.5M5 19l5.5-5.5" /></Line>
export const Eye = ({ off }: { off: boolean }) => (
  <Line>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="m4 4 16 16" />}
  </Line>
)
export const WeekIcon = () => <Line size={20}><path d="M4 9v6M9.3 9v6M14.7 9v6M20 9v6" strokeWidth="2.6" /></Line>
export const RowIcon = () => <Line size={20}><path d="M7 8l-4 4 4 4M17 8l4 4-4 4M10 12h4" /></Line>
export const MonthIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {[5, 12, 19].flatMap((x) => [5, 12, 19].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" />))}
  </svg>
)

const FLAME = 'M12.9 1.9c.5 3-.7 4.9-2.4 6.8-1.2 1.3-2.2 2.6-2.4 4.3-.9-.6-1.5-1.5-1.7-2.7C4.700 12 3.800 13.700 3.800 15.500 3.800 19.700 7.400 22.400 12 22.400s8.200-2.900 8.200-7.300c0-5.500-5.300-7-7.300-13.200Z'
export const Flame = ({ lit, size = 24 }: { lit: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={lit ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
    <path d={FLAME} />
  </svg>
)

// Solid icons, for the bottom bar and the log menu
const Solid = ({ children }: { children: ReactNode }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    {children}
  </svg>
)
export const HomeIcon = () => <Solid><path d="M10.700 3.300a2 2 0 0 1 2.600 0l7 6a2 2 0 0 1 .7 1.500V19a2 2 0 0 1-2 2h-3.500a1 1 0 0 1-1-1v-4a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1v4a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-8.200a2 2 0 0 1 .7-1.500Z" /></Solid>
export const WorkoutIcon = () => (
  <Solid>
    <rect x="8" y="10.600" width="8" height="2.800" />
    <rect x="5" y="5" width="4" height="14" rx="1.600" />
    <rect x="15" y="5" width="4" height="14" rx="1.600" />
    <rect x="1.500" y="8" width="2.700" height="8" rx="1.300" />
    <rect x="19.800" y="8" width="2.700" height="8" rx="1.300" />
  </Solid>
)
export const ShoeIcon = () => <Solid><path d="M3 8.200c0-.9 1-1.300 1.700-.8 1.300 1 3 1 4.300 0 .5-.4 1.200-.3 1.600.2l2.900 3.700c.5.600 1.200 1 2 1.200l2.700.5c1.700.3 2.900 1.600 2.900 3.200H3Z" /><path d="M3 17.600h18.100v.4a2 2 0 0 1-2 2H4.800A1.800 1.800 0 0 1 3 18.200Z" /></Solid>
// A speech bubble with the keyhole of Lin's own icon in it
export const AskIcon = () => <Solid><path fillRule="evenodd" d="M12 2.800c-5.500 0-9.800 3.700-9.800 8.500 0 2.700 1.400 5 3.500 6.600-.1 1.200-.6 2.200-1.300 3-.3.4 0 1 .5.9 2-.2 3.700-1 5-2 .7.1 1.400.2 2.100.2 5.500 0 9.800-3.800 9.800-8.700s-4.300-8.500-9.800-8.500Zm0 3.700a2.600 2.600 0 0 1 1.300 4.850l.75 3.650a.6.6 0 0 1-.6.700h-2.900a.6.6 0 0 1-.6-.7l.75-3.650A2.600 2.600 0 0 1 12 6.500Z" /></Solid>
export const DietIcon = () => (
  <Solid>
    <path d="M4.500 3a.9.9 0 0 1 1.800 0v4.500h1V3a.9.9 0 0 1 1.800 0v4.500h1V3a.9.9 0 0 1 1.800 0v5.200a3.700 3.700 0 0 1-2.500 3.500V20.500a1.450 1.450 0 0 1-2.900 0v-8.800A3.700 3.700 0 0 1 4.500 8.200Z" />
    <path d="M18.700 2.200c.5-.1.9.3.9.8v17.500a1.450 1.450 0 0 1-2.900 0V14.500h-1.500a1 1 0 0 1-1-1c0-5.200 1.200-10.300 4.500-11.300Z" />
  </Solid>
)
export const FriendsIcon = () => (
  <Solid>
    <circle cx="9" cy="7.600" r="4.100" />
    <path d="M9 13.300c-4.200 0-7.500 2.300-7.500 5.400 0 1 .7 1.600 1.700 1.600h11.600c1 0 1.700-.6 1.700-1.600 0-3.100-3.300-5.400-7.500-5.400Z" />
    <path d="M15.200 11.500a4.100 4.100 0 0 0 0-7.900 6.100 6.100 0 0 1 0 7.900ZM18.500 20.300h2.300c1 0 1.700-.6 1.700-1.600 0-2.500-2-4.400-5-5.100 1.700 1.300 2.600 3 2.600 5 0 .6-.1 1.200-.4 1.700Z" />
  </Solid>
)
export const BankIcon = () => <Solid><path fillRule="evenodd" d="M7 2.500A1.500 1.500 0 0 0 5.500 4v1.500A1.500 1.500 0 0 0 7 7h10a1.500 1.500 0 0 0 1.500-1.500V4A1.500 1.500 0 0 0 17 2.500ZM6.500 8.500A2.500 2.500 0 0 0 4 11v8a2.500 2.500 0 0 0 2.500 2.500h11A2.500 2.500 0 0 0 20 19v-8a2.500 2.500 0 0 0-2.500-2.500ZM8 12h8v5H8Z" /></Solid>
export const HomeFood = () => <Solid><path fillRule="evenodd" d="M7.500 2A2.500 2.500 0 0 0 5 4.500V9h14V4.500A2.500 2.500 0 0 0 16.500 2ZM8 4.500h1.800V7H8ZM5 10.500v8.500a2.500 2.500 0 0 0 2 2.450V22.500h2.200v-1h5.600v1H17v-1.050a2.500 2.500 0 0 0 2-2.450v-8.500Zm3 2h1.800V16H8Z" /></Solid>
export const CameraIcon = () => <Solid><path fillRule="evenodd" d="M9.300 4a2 2 0 0 0-1.700.9L6.500 6.500H4.500a2.500 2.500 0 0 0-2.500 2.500v8.500A2.500 2.500 0 0 0 4.500 20h15a2.500 2.500 0 0 0 2.500-2.500V9a2.500 2.500 0 0 0-2.500-2.500h-2L16.400 4.900A2 2 0 0 0 14.700 4ZM12 17.200a4.300 4.300 0 1 0 0-8.600 4.300 4.300 0 0 0 0 8.600Zm0-2a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600Z" /></Solid>
export const ScaleIcon = () => <Solid><path fillRule="evenodd" d="M5.500 3A2.500 2.500 0 0 0 3 5.500v13A2.500 2.500 0 0 0 5.500 21h13a2.500 2.500 0 0 0 2.500-2.500v-13A2.500 2.500 0 0 0 18.500 3ZM12 5.500a6.200 6.200 0 0 1 5.400 3.100l-3 3.900a1 1 0 0 1-.8.400h-3.200a1 1 0 0 1-.8-.4l-3-3.900A6.200 6.200 0 0 1 12 5.500Zm-.2 2.200-1 3.400h1.700l.6-3.200a.65.65 0 0 0-1.300-.2Z" /></Solid>
export const FeelIcon = () => <Solid><path fillRule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM8.700 8.300a1.350 1.350 0 1 1 0 2.700 1.350 1.350 0 0 1 0-2.700Zm6.600 0a1.350 1.350 0 1 1 0 2.700 1.350 1.350 0 0 1 0-2.700Zm-7 5.600a1 1 0 0 1 1.400.2c.6.8 1.400 1.200 2.300 1.200s1.700-.4 2.300-1.200a1 1 0 0 1 1.600 1.200c-1 1.300-2.400 2-3.900 2s-2.900-.7-3.900-2a1 1 0 0 1 .2-1.400Z" /></Solid>
export const GlobeIcon = () => <Line><circle cx="12" cy="12" r="8.800" /><path d="M3.200 12h17.600M12 3.200c2.400 2.300 3.600 5.300 3.600 8.800s-1.200 6.500-3.600 8.800c-2.400-2.300-3.600-5.300-3.600-8.800s1.200-6.500 3.600-8.800Z" /></Line>
export const BarcodeIcon = () => <Solid><path d="M2.500 5h2.200v14H2.500ZM6.300 5h1.100v14H6.300ZM9 5h2.700v14H9ZM13.300 5h1.100v14h-1.100ZM16 5h1.700v14H16ZM19.300 5h2.200v14h-2.200Z" /></Solid>
export const LabelIcon = () => <Solid><path fillRule="evenodd" d="M6 2.500A2.500 2.500 0 0 0 3.500 5v14A2.500 2.500 0 0 0 6 21.500h12a2.500 2.500 0 0 0 2.500-2.500V5A2.500 2.500 0 0 0 18 2.500ZM7 6.500h10v2.800H7Zm0 5h6v1.700H7Zm8 0h2v1.700h-2Zm-8 4h6v1.700H7Zm8 0h2v1.700h-2Z" /></Solid>
export const StepsIcon = () => <Solid><path d="M8.300 2.500c2.300 0 3.500 2.300 3.300 5-.1 1.600-.7 2.900-.9 4.300l-4.800-.6C5.700 9.800 4.900 8.600 4.900 7c0-2.500 1.200-4.500 3.400-4.500ZM5.800 13l4.600.6v.8a2.350 2.350 0 1 1-4.700-.3ZM16.200 7.500c2.200 0 3.400 2 3.400 4.500 0 1.600-.8 2.800-1 4.200l-4.800.6c-.2-1.400-.8-2.700-.9-4.300-.2-2.700 1-5 3.300-5ZM18.700 18l.1 1.100a2.350 2.350 0 1 1-4.700.3v-.8Z" /></Solid>
export const MoonIcon = () => <Solid><path d="M10.300 2.900c.6-.2 1.100.4.900 1a7.600 7.600 0 0 0 8.900 10.400c.6-.1 1.100.5.800 1A9.500 9.500 0 1 1 10.300 2.900Z" /></Solid>
export const WaterIcon = () => <Solid><path d="M12.700 2.700a1 1 0 0 0-1.400 0C8.500 5.600 5 10.200 5 14.300a7 7 0 0 0 14 0c0-4.100-3.500-8.700-6.300-11.600Z" /></Solid>
export const CaloriesIcon = () => <Solid><path d={FLAME} /></Solid>
export const ProteinIcon = () => <Solid><path d="M12 2.300c-3.700 0-7 6-7 11.200a7 7 0 0 0 14 0C19 8.300 15.700 2.300 12 2.300Z" /></Solid>
