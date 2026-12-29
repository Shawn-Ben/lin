import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { FeelCard, type FeelTask } from '../components/Feel.tsx'
import { Goals } from '../components/Goals.tsx'
import { Plus } from '../components/Icons.tsx'
import { Streak } from '../components/Streak.tsx'
import type { DateKey } from '../lib/dates.ts'
import { currentDevice, needsInstallGuide } from '../lib/install.ts'
import { settle } from '../lib/motion.ts'
import type { Data, WidgetId } from '../lib/store.ts'
import { Grid } from '../widgets/Grid.tsx'
import { Library } from '../widgets/Library.tsx'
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
}

export function Home({ data, today, editing, onEdit, onOpen, onLog, onWeigh, onFeel }: Props) {
  const [library, setLibrary] = useState(false)

  return (
    <>
      {!editing && <WeighInCard data={data} today={today} onWeigh={onWeigh} />}
      {!editing && <GoalFixed data={data} />}
      <Streak data={data} today={today} />
      {data.layout.length === 0 && (
        <div className="grid-empty">
          <p>Your tracker is empty. Pick what you want to see each day.</p>
          <button type="button" className="key" onClick={() => setLibrary(true)}>
            <Plus /> Add widgets
          </button>
        </div>
      )}
      <Grid data={data} today={today} editing={editing} onEdit={onEdit} onOpen={onOpen} onLog={onLog} />
      {!editing && <FeelCard data={data} today={today} onFeel={onFeel} />}
      <Goals data={data} today={today} />

      {showInstallGuide && (
        <section className="install" aria-labelledby="install-title">
          <h2 id="install-title">Add it to your Home Screen</h2>
          <ol>
            <li>Tap the Share button in Safari.</li>
            <li>Choose Add to Home Screen.</li>
            <li>Tap Add, then open the app from its new icon.</li>
          </ol>
        </section>
      )}

      <AnimatePresence>
        {editing && (
          <motion.div className="edit-bar" initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={settle}>
            <button type="button" className="key dark" onClick={() => setLibrary(true)}>
              <Plus /> Add widgets
            </button>
            <button type="button" className="key" onClick={() => onEdit(false)}>
              Done
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Library open={library} data={data} onClose={() => setLibrary(false)} />
    </>
  )
}
