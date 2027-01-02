import { useMemo } from 'react'
import { FeelCard, type FeelTask } from '../components/Feel.tsx'
import { Goals } from '../components/Goals.tsx'
import { RecapCard } from '../components/Recap.tsx'
import { AtStake } from '../components/Stake.tsx'
import { Streak } from '../components/Streak.tsx'
import type { DateKey } from '../lib/dates.ts'
import { recapDue } from '../lib/recap.ts'
import { currentDevice, needsInstallGuide } from '../lib/install.ts'
import { dayOf, emptyData, type Data, type WidgetId } from '../lib/store.ts'
import { cardPiece, type Piece } from '../widgets/piece.tsx'
import { Pieces } from '../widgets/Pieces.tsx'
import { list } from '../widgets/places.ts'
import { GoalFixed } from '../workout/GoalFixed.tsx'
import { WeighInCard } from '../workout/WeighIn.tsx'
import './Home.css'

const showInstallGuide = needsInstallGuide(currentDevice())

type Props = {
  data: Data
  today: DateKey
  editing: boolean
  onEdit: (on: boolean) => void
  onOpen: (id: WidgetId) => void
  onLog: (id: WidgetId) => void
  onWeigh: () => void
  onFeel: (task: FeelTask) => void
  onRecap: (monday: DateKey) => void
}

export function Home({ data, today, editing, onEdit, onOpen, onLog, onWeigh, onFeel, onRecap }: Props) {
  const recap = useMemo(() => recapDue(data, today), [data, today])
  const pieces: Piece[] = [
    { ...list('recap'), body: recap && <RecapCard recap={recap} onOpen={() => onRecap(recap.monday)} /> },
    { ...list('streak'), body: <Streak data={data} today={today} /> },
    ...emptyData().layout.map((l) => cardPiece(l.id, { data, today, onOpen, onLog }, l.size)),
    { ...list('feel'), body: dayOf(data, today).feels?.length ? null : <FeelCard data={data} today={today} onFeel={onFeel} /> },
    { ...list('goals'), body: <Goals data={data} today={today} /> },
  ]
  return (
    <>
      {!editing && <AtStake data={data} today={today} />}
      {!editing && <WeighInCard data={data} today={today} onWeigh={onWeigh} />}
      {!editing && <GoalFixed data={data} />}
      <Pieces page="home" pieces={pieces} data={data} editing={editing} onEdit={onEdit} />

      {showInstallGuide && !editing && (
        <section className="install" aria-labelledby="install-title">
          <h2 id="install-title">Add it to your Home Screen</h2>
          <ol>
            <li>Tap the Share button in Safari.</li>
            <li>Choose Add to Home Screen.</li>
            <li>Tap Add, then open the app from its new icon.</li>
          </ol>
        </section>
      )}
    </>
  )
}
