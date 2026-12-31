import { useState } from 'react'
import { ChevronRight } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { AIMS } from '../lib/answers.ts'
import type { DateKey } from '../lib/dates.ts'
import { answersOf } from '../lib/progress.ts'
import type { Data } from '../lib/store.ts'
import { MIXED, SKIP, supplementsFor } from '../lib/supplements.ts'
import './supplements.css'

export function SupplementDoor({ data, today }: { data: Data; today: DateKey }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="section">
      <button type="button" className="key dark block bank-open" onClick={() => setOpen(true)}>
        <span>
          Supplements
          <small>What’s worth it, and what to skip</small>
        </span>
        <ChevronRight />
      </button>
      <Sheet open={open} title="Supplements" onClose={() => setOpen(false)}>
        <Guide data={data} today={today} />
      </Sheet>
    </div>
  )
}

function Guide({ data, today }: { data: Data; today: DateKey }) {
  // Asked every time and never saved: it can change, and it's nobody's business
  const [medicine, setMedicine] = useState<'yes' | 'no' | ''>('')
  const found = supplementsFor(data, today)
  const aim = AIMS.find((a) => a.id === answersOf(data)?.aim)?.name.toLowerCase()
  return (
    <>
      <p className="supp-first">Food first. Nothing here replaces eating well, training and sleeping enough.</p>
      {found.state === 'unknown' && <p className="note">Lin needs your answers about your body, health and goal first, to know what’s safe and useful for you. They’re in your profile, under “Your goal and answers”.</p>}
      {found.state === 'doctor' && <Doctor why="Because of your age or your health answers, Lin doesn’t suggest any supplements. Ask a doctor or dietitian before you take one." />}
      {found.state === 'ok' && (
        <>
          <div className="field">
            <span>Do you take medicine, or have a heart or kidney condition?</span>
            <Segmented<'yes' | 'no' | ''>
              label="Do you take medicine, or have a heart or kidney condition?"
              value={medicine}
              onChange={setMedicine}
              options={[
                { id: 'no', label: 'No' },
                { id: 'yes', label: 'Yes' },
              ]}
            />
            <small className="note">Your answer isn’t saved.</small>
          </div>
          {medicine === 'yes' && <Doctor why="Some supplements don’t mix with medicine, or aren’t safe with a heart or kidney condition. Show your doctor or pharmacist the exact product before you take it." />}
          {medicine === 'no' &&
            (found.tips.length ? (
              <section aria-labelledby="supp-worth">
                <h3 id="supp-worth">Worth a look if you want to {aim}</h3>
                <ul className="supps">
                  {found.tips.map((t) => (
                    <li key={t.name}>
                      <b>{t.name}</b>
                      <strong>{t.dose}</strong>
                      <p>{t.why}</p>
                      {t.notes?.map((n) => (
                        <p key={n}>{n}</p>
                      ))}
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <p className="note">You want to {aim}, and no supplement is needed for that.</p>
            ))}
        </>
      )}
      <details className="tips">
        <summary>Not enough proof yet</summary>
        <Reasons list={MIXED} />
      </details>
      <details className="tips">
        <summary>Skip these</summary>
        <Reasons list={SKIP} />
      </details>
      <p className="note">
        If you buy one, choose a product that an independent lab tested, such as Informed Sport or NSF Certified for Sport. This is general information from the{' '}
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6090881/" target="_blank" rel="noreferrer">
          2018 ISSN review
        </a>
        , not medical advice.
      </p>
    </>
  )
}

const Doctor = ({ why }: { why: string }) => (
  <div className="supp-doctor" role="status">
    <h3>Ask your doctor first</h3>
    <p>{why}</p>
  </div>
)
const Reasons = ({ list }: { list: { name: string; why: string }[] }) => (
  <dl>
    {list.map(({ name, why }) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{why}</dd>
      </div>
    ))}
  </dl>
)
