import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Compass, ListOrdered } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { findPlace } from '../lib/data'
import { useI18n } from '../lib/i18n'
import type { LichiiTelemetryState } from '../lib/lichii-types'
import { useLichiiPosition } from '../lib/useLichiiTracker'
import { read, useStored, write } from '../lib/storage'
import { detailedSlot, enabledSlot, useGuideState, type GuideState } from '../lib/useGuideState'
import { chapters, objectives } from '../lib/walkthrough'
import { storyRewards } from '../lib/walkthrough-rewards'
import { WalkthroughDetours } from './WalkthroughDetours'
import { GuideArticle, useGuideEntryId } from './WalkthroughWiki'
import { lostWoodsDirectionParts } from '../lib/walkthrough-lost-woods'
import { GuideRoute } from './WalkthroughRoute'
import { QuestMarkersToggle, QuestTargetList } from './WalkthroughQuest'

export { enabledSlot }

const controlClass = 'inline-flex items-center gap-1.5 rounded-md border border-ink-600 px-2 py-1 text-xs text-parchment-50 hover:border-parchment-400 hover:bg-ink-700 focus-visible:outline focus-visible:outline-[#e8c04a]'

export function Walkthrough({ state, viewedZone }: { state: LichiiTelemetryState; viewedZone?: string }) {
  const { t } = useI18n()
  const savedEnabled = useStored(enabledSlot)
  const entryId = useGuideEntryId()
  const enabled = savedEnabled || !!entryId
  return (
    <section className={`pointer-events-auto ${viewedZone ? 'mt-3 ' : ''}${enabled ? 'w-full max-w-[24rem]' : ''}`} aria-label={t('walkthrough.title')}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={enabled}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-[#e8c04a] ${
            enabled
              ? 'border-moss/60 bg-moss/15 text-parchment-50'
              : 'border-ink-600 bg-ink-800/85 text-parchment-200 hover:border-[#e8c04a]/60 hover:text-parchment-50'
          }`}
          onClick={() => write(enabledSlot, !savedEnabled)}
        >
          <Compass size={14} aria-hidden className={enabled ? 'text-moss' : 'text-[#e8c04a]'} />
          <span>{t('walkthrough.title')}</span>
        </button>
        {entryId && (viewedZone ? (
          <Link to="/$zone" params={{ zone: viewedZone }} hash="" className="text-xs text-parchment-300 underline hover:text-parchment-100">{t('walkthrough.closeEntry')}</Link>
        ) : (
          <Link to="/" hash="" className="text-xs text-parchment-300 underline hover:text-parchment-100">{t('walkthrough.closeEntry')}</Link>
        ))}
      </div>
      {enabled && <Guide state={state} viewedZone={viewedZone} entryId={entryId} />}
    </section>
  )
}

function Guide({ state, viewedZone, entryId }: { state: LichiiTelemetryState; viewedZone?: string; entryId: string | null }) {
  const { t, tPlace, tWalkthrough } = useI18n()
  const guide = useGuideState(state)
  const { live, saveScope, progressSlot, progress, gear, currentZone, next } = guide
  const area = viewedZone ?? currentZone ?? undefined
  const localDirection = currentZone ? next?.from?.[currentZone] : undefined
  const destination = next ? findPlace(next.destination.zone) : undefined
  const destinationName = destination ? tPlace(destination.id, destination.name) : (next?.destination.name ?? '')
  const previous = next ? objectives[objectives.indexOf(next) - 1] : undefined
  const claimingReward = previous?.heart && currentZone === previous.destination.zone &&
    live && state.authoritativeHeartContainers && state.collectedHeartContainerIds?.includes(previous.heart)
  const lastManualDone = progress.done.at(-1)
  const chapter = chapters.find((group) => next && group.objectives.includes(next))
  const lostWoodsTarget = next?.id === 'saria' ? 'meadow' : next?.id === 'bracelet' ? 'goron' : null

  return (
    <div className="mt-2 max-h-[44dvh] space-y-3 overflow-y-auto rounded-lg border border-ink-600/80 bg-ink-950/90 p-3 text-left shadow-lg [color-scheme:dark]">
      {entryId && <GuideArticle id={entryId} />}
      <div aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#e8c04a]">{t('walkthrough.mainStory')}</p>
          <div className="flex flex-wrap justify-end gap-1">
            <QuestMarkersToggle />
            <button
              type="button"
              aria-pressed={guide.detailed}
              onClick={() => write(detailedSlot, !guide.detailed)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium focus-visible:outline focus-visible:outline-[#e8c04a] ${
                guide.detailed ? 'border-moss/60 bg-moss/15 text-parchment-50' : 'border-ink-600 text-parchment-300 hover:border-parchment-400 hover:text-parchment-50'
              }`}
            >
              <ListOrdered size={12} aria-hidden className={guide.detailed ? 'text-moss' : ''} />
              {t('walkthrough.detailed')}
            </button>
          </div>
        </div>
        {next ? (
          <>
            <h2 className="mt-0.5 font-serif text-lg leading-tight text-parchment-50">{tWalkthrough(next.title)}</h2>
            <p className="mt-1 text-xs text-parchment-400">
              {chapter ? tWalkthrough(chapter.title) : ''}{next.age && ` · ${next.age === 'child' ? t('panel.ageChild') : t('panel.ageAdult')}`}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-parchment-200">{tWalkthrough(localDirection ?? next.hint)}</p>
            {storyRewards[next.id] && (
              <p className="mt-1 text-xs font-medium text-[#e8c04a]">{t('walkthrough.reward', { reward: tWalkthrough(storyRewards[next.id]!) })}</p>
            )}
            {claimingReward && (
              <p className="mt-1 text-xs text-parchment-400">{t('walkthrough.bossLightHint')}</p>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-parchment-200">{t('walkthrough.endOfGuide')}</p>
        )}
      </div>
      {next && (
        <>
          {currentZone === 'lost-woods' && state.mapId === 'principal' && lostWoodsTarget && (
            <LostWoodsHint target={lostWoodsTarget} />
          )}
          <QuestTargetList guide={guide} />
          {guide.detailed && guide.steps.length > 0 ? (
            <DetailedSteps guide={guide} />
          ) : (
            <details key={next.id} className="text-sm text-parchment-200">
              <summary className="cursor-pointer text-xs font-semibold text-parchment-100">{t('walkthrough.showSteps')}</summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
                {next.steps.map((step) => <li key={step}>{tWalkthrough(step)}</li>)}
              </ol>
            </details>
          )}
          <GuideRoute guide={guide} state={state} viewedZone={viewedZone} />
          <div className="flex flex-wrap items-center gap-2">
            {viewedZone !== next.destination.zone && (
              <Link to="/$zone" params={{ zone: next.destination.zone }} className={controlClass}>
                {t('walkthrough.mapLink', { place: destinationName })}
              </Link>
            )}
            <button
              type="button"
              className={controlClass}
              onClick={() => {
                const latest = read(progressSlot)
                if (!latest.done.includes(next.id)) {
                  write(progressSlot, { ...latest, done: [...latest.done, next.id] })
                }
              }}
            >
              {t('walkthrough.finished')}
            </button>
          </div>
        </>
      )}
      {area && <WalkthroughDetours zone={area} state={state} gear={gear} liveHere={currentZone === area} saveScope={saveScope} entryId={entryId} />}
      <details className="border-t border-ink-700 pt-2 text-xs text-parchment-400">
        <summary className="cursor-pointer text-parchment-200">{t('walkthrough.checkpoint')}</summary>
        <p className="mt-2">
          {saveScope === 'manual' ? t('walkthrough.checkpointManual') : t('walkthrough.checkpointSlot', { slot: state.activeSaveSlot ?? '' })}
          {' '}{t('walkthrough.checkpointChoose')}
        </p>
        <label className="mt-2 block" htmlFor="walkthrough-checkpoint">{t('walkthrough.resumeFrom')}</label>
        <select
          id="walkthrough-checkpoint"
          className="mt-1 block w-full rounded border border-ink-600 bg-ink-900 p-1.5 text-parchment-50"
          value={progress.resume ?? ''}
          onChange={(event) => write(progressSlot, { ...read(progressSlot), resume: event.target.value || null })}
        >
          <option value="">{t('walkthrough.useTracked')}</option>
          {chapters.map((group) => (
            <optgroup key={group.title} label={tWalkthrough(group.title)}>
              {group.objectives.map((objective) => <option key={objective.id} value={objective.id}>{tWalkthrough(objective.title)}</option>)}
            </optgroup>
          ))}
        </select>
        {lastManualDone && (
          <button
            type="button"
            className={`${controlClass} mt-2`}
            onClick={() => {
              const latest = read(progressSlot)
              write(progressSlot, { ...latest, done: latest.done.filter((id) => id !== lastManualDone) })
            }}
          >
            {t('walkthrough.undoLast')}
          </button>
        )}
      </details>
    </div>
  )
}

function DetailedSteps({ guide }: { guide: GuideState }) {
  const { t, tWalkthrough } = useI18n()
  const { next, steps, stepIndex, stepSlot } = guide
  const list = useRef<HTMLOListElement>(null)
  // The list scrolls on its own and opens on the step you are on, not on step 1; the panel around it stays put.
  useEffect(() => {
    const ol = list.current
    const current = ol?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!ol || !current) return
    ol.scrollTop = Math.max(0, current.offsetTop - 4)
  }, [stepIndex, next?.id])
  if (!next) return null
  const go = (index: number) => write(stepSlot, { id: next.id, index })
  return (
    <div className="rounded-md border border-ink-700 bg-ink-900/60 p-2 text-sm text-parchment-200">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-parchment-100">{t('walkthrough.stepOf', { step: stepIndex + 1, total: steps.length })}</p>
        <div className="flex gap-1">
          <button type="button" className={`${controlClass} cursor-pointer px-1.5 disabled:cursor-default disabled:opacity-40`} disabled={stepIndex === 0}
            aria-label={t('walkthrough.prevStep')} title={t('walkthrough.prevStep')} onClick={() => go(stepIndex - 1)}>
            <ChevronLeft size={13} aria-hidden />
          </button>
          <button type="button" className={`${controlClass} cursor-pointer px-1.5 disabled:cursor-default disabled:opacity-40`} disabled={stepIndex >= steps.length - 1}
            aria-label={t('walkthrough.nextStep')} title={t('walkthrough.nextStep')} onClick={() => go(stepIndex + 1)}>
            <ChevronRight size={13} aria-hidden />
          </button>
        </div>
      </div>
      <ol ref={list} className="relative mt-2 max-h-48 space-y-1.5 overflow-y-auto leading-relaxed">
        {steps.map((step, index) => (
          <li key={step.text}>
            <button
              type="button"
              aria-current={index === stepIndex ? 'step' : undefined}
              onClick={() => go(index)}
              className={`flex w-full cursor-pointer gap-2 rounded px-1 py-0.5 text-left ${
                index === stepIndex ? 'bg-[#e8c04a]/15 text-parchment-50' : index < stepIndex ? 'text-parchment-400' : 'hover:bg-ink-800'
              }`}
            >
              <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                index === stepIndex ? 'bg-[#e8c04a] text-ink-950' : 'bg-ink-700 text-parchment-200'
              }`} aria-hidden>{index + 1}</span>
              <span>{tWalkthrough(step.text)}</span>
            </button>
          </li>
        ))}
      </ol>
      {steps[stepIndex]?.details?.length ? (
        // The step you are on, whole: the same directions the in-game Details screen shows.
        <ol className="mt-2 max-h-64 list-decimal space-y-1.5 overflow-y-auto border-t border-ink-700 pt-2 pl-5 leading-relaxed text-parchment-100">
          {steps[stepIndex]!.details!.map((paragraph) => (
            <li key={paragraph}>{tWalkthrough(paragraph)}</li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

function LostWoodsHint({ target }: { target: 'meadow' | 'goron' }) {
  const { t, tWalkthrough } = useI18n()
  const { mapFraction } = useLichiiPosition()
  const parts = mapFraction && lostWoodsDirectionParts(mapFraction, target)
  if (!parts) return null
  const junction = tWalkthrough(parts.junction)
  const dirKey = parts.kind === 'go'
    ? parts.direction === 'up'
      ? 'walkthrough.dirUp'
      : parts.direction === 'down'
        ? 'walkthrough.dirDown'
        : parts.direction === 'left'
          ? 'walkthrough.dirLeft'
          : 'walkthrough.dirRight'
    : null
  const direction = parts.kind === 'continue'
    ? t('walkthrough.lwContinue', { junction })
    : t('walkthrough.lwGo', { direction: t(dirKey!), junction })
  return <p className="text-sm font-medium leading-snug text-[#e8c04a]">{direction}</p>
}
