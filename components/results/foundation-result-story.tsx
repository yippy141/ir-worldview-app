"use client"

import { ResultReveal } from "@/components/results/result-reveal"

import Link from "next/link"
import { ProfileMethodCallout } from "@/components/results/profile-method-callout"
import { WorkedApplication } from "@/components/results/worked-application"
import type { CSSProperties, ReactNode } from "react"
import { FoundationHeroMark } from "@/components/results/foundation-hero-mark"
import { FoundationDimensionSummary } from "@/components/results/foundation-dimension-summary"
import { FoundationFriendCompare } from "@/components/results/foundation-friend-compare"
import { FoundationLocalEvidence } from "@/components/results/foundation-local-evidence"
import { NearestAlternative, type ComparisonRow } from "@/components/results/nearest-alternative"
import { ARCHETYPE_MATRIX_CELLS } from "@/lib/field/archetype-matrix"
import type { PureArchetypeCode } from "@/lib/archetype-marks"
import {
  lensFromFamily,
  type Archetype,
  type BlendArchetype,
} from "@/lib/archetypes"
import { buildFoundationContributionCopy } from "@/lib/results/foundation-contribution-copy"
import { formatFoundationContribution, type FoundationContributionRow } from "@/lib/results/foundation-contributions"
import type { FoundationPayoff } from "@/lib/results/foundation-payoff"
import { foundationMidpointCopy, ambiguousFoundationCopy, foundationLensSubtitle, type FoundationPresentation, buildFoundationResultHeading } from "@/lib/results/foundation-result-heading"
import { dimensionLabels } from "@/lib/quiz-schema"
import type {
  FamilyKey,
  FoundationQuestionSet,
  FoundationTier,
} from "@/lib/types"
import styles from "./foundation-result-story.module.css"

type PressureCase = {
  title: string
  theme: string
  question: string
  reason: string
  href: string | null
}

type NextAction = {
  href: string
  label: string
  reason: string
}

export type FoundationResultStoryProps = {
  payload: string
  presentation: FoundationPresentation
  resultTier: FoundationTier
  questionSet: FoundationQuestionSet | null
  legacy: boolean
  lowDifferentiation: boolean
  primaryFamily: FamilyKey
  primaryLabel: string
  runnerUpFamily: FamilyKey
  runnerUpLabel: string
  archetype: Archetype | BlendArchetype
  archetypeCode: string
  archetypeCodeSpeech: string
  archetypeCodeKey: string
  comparisonRows: ComparisonRow[]
  contributionRows: FoundationContributionRow[]
  payoff: FoundationPayoff
  pressureCase: PressureCase | null
  nextAction: NextAction
  share: ReactNode
  utility: ReactNode
}

export function FoundationResultStory(props: FoundationResultStoryProps) {
  const heading = buildFoundationResultHeading(props)
  const midpointPosture = !props.legacy && props.presentation.dimensionScores.restraint === 4
  const midpoint = foundationMidpointCopy(props.presentation)
  const ambiguous = !props.presentation.showArchetype
  const ambiguityCopy = ambiguousFoundationCopy(props.presentation)
  const primaryCode = matrixCode(
    props.primaryFamily,
    props.archetype,
  )
  const runnerCode = matrixCode(
    props.runnerUpFamily,
    props.archetype,
  )
  const markPrimaryCode = "archetypes" in props.archetype
    ? props.archetype.archetypes.find(
        ({ familyKey }) => familyKey === props.primaryFamily,
      )?.code
    : null

  const chapters: StoryChapterDefinition[] = [
    {
      id: "nearest",
      number: "01",
      title: `${props.primaryLabel} and ${props.runnerUpLabel}`,
      copy: (
        <>
          <p>
            {`${props.payoff.mainTension.rivalArgument} The rows below put your positions beside what each interpretation expects.`}
          </p>
        </>
      ),
      visualLabel: "Nearest modeled alternative",
      renderVisual: () => (
        <NearestAlternative
          primaryLabel={props.primaryLabel}
          runnerUpLabel={props.runnerUpLabel}
          rows={props.comparisonRows}
        />
      ),
    },
    {
      id: "contribution",
      number: "02",
      title: "Which scores explain the difference?",
      copy: (() => {
        // Personalized sentences depend on contributionRows (signedContribution
        // per dimension, primary minus runner-up), on legacy, and on
        // lowDifferentiation. The builder asserts nothing those fields do not
        // contain; see lib/results/foundation-contribution-copy.ts.
        const copy = buildFoundationContributionCopy({
          rows: props.contributionRows,
          legacy: props.legacy,
          lowDifferentiation: props.lowDifferentiation,
          primaryLabel: props.primaryLabel,
          runnerUpLabel: props.runnerUpLabel,
          dimensionLabel: (dimension) => dimensionLabels[dimension],
        })
        if (copy.unavailableNote) {
          return (
            <>
              <p>{copy.lead}</p>
            </>
          )
        }
        return (
          <>
            <p>{copy.lead}</p>
            <p>
              Each row shows how far one dimension pulled toward one interpretation or the other.
            </p>
            <details>
              <summary>How this is calculated</summary>
              <p>
                Each row is one term in the comparison of {props.primaryLabel} with {props.runnerUpLabel}: your position on that dimension, weighted by how differently the two traditions treat it. <Link href="/method">Method</Link> has the full calculation.
              </p>
            </details>
          </>
        )
      })(),
      visualLabel: "Which dimensions favor each interpretation?",
      renderVisual: () => (
        <ContributionView
          rows={props.contributionRows}
          primaryLabel={props.primaryLabel}
          runnerUpLabel={props.runnerUpLabel}
          unavailable={props.legacy ? "legacy" : props.contributionRows.length === 0 ? "unavailable" : null}
        />
      ),
    },
    {
      id: "matrix",
      number: "03",
      title: "Orientation Matrix",
      copy: (
        <>
          <p>
            {/* The closeness sentence depends on lowDifferentiation (the gap
                between the two rounded family scores is under the calibrated
                threshold). Matrix cells are a display grid, not a distance. */}
            {midpointPosture ? "The restraint score is at the midpoint. Neither posture row is highlighted. " : `The matrix highlights ${props.primaryLabel} and ${props.runnerUpLabel} under your posture, beside the interpretations that share it. `}
            {props.lowDifferentiation
              ? `The two traditions scored close together.`
              : `Read across each row to see how the same posture fits different traditions.`}
          </p>
        </>
      ),
      visualLabel: "The Foundation interpretations",
      renderVisual: () => (
        <ArchetypeMatrix primaryCode={midpointPosture ? null : primaryCode} runnerCode={midpointPosture ? null : runnerCode} />
      ),
    },
    {
      id: "case",
      number: "06",
      title: props.pressureCase ? "Test the interpretation against a reviewed case" : "Try a decision",
      copy: <p>{props.pressureCase ? "Read the historical case and decide which explanation fits the evidence." : "Work through a concrete choice and consider which condition would change your response."}</p>,
      visualLabel: "Reviewed historical case",
      renderVisual: () => props.pressureCase ? (
        <CasePanel pressureCase={props.pressureCase} />
      ) : (
        <p className={styles.visualNote}>
          <Link href="/decisions">Explore a decision</Link>
        </p>
      ),
    },

  ]

  const visibleChapters = ambiguous
    ? chapters.filter(chapter => ["case"].includes(chapter.id))
    : chapters
  const workedCase: StoryChapterDefinition = {
    id: "worked-case", number: "worked", title: "An unscored reflection example",
    copy: <p>Consider what evidence you would need before accepting the deal.</p>,
    visualLabel: "Apply the interpretation to a concrete dispute",
    renderVisual: () => <><WorkedApplication example={props.payoff.interpretation.example} /><p>{props.payoff.interpretation.followUp.question}</p></>,
  }
  if (!ambiguous) visibleChapters.splice(4, 0, workedCase)

  return (
    <article
      className={styles.story}
      data-foundation-result-story
      data-foundation-presentation={props.presentation.kind}
    >
      <ResultReveal domain="foundation" payload={props.payload}><header className={styles.frontispiece} aria-labelledby="foundation-result-heading">
        {!ambiguous && !midpoint && (markPrimaryCode ? <FoundationHeroMark payload={props.payload} code={props.archetype.code as BlendArchetype["code"]} primaryCode={markPrimaryCode} />
          : <FoundationHeroMark payload={props.payload} code={props.archetype.code as PureArchetypeCode} />)}
        <h1 id="foundation-result-heading">{ambiguous ? ambiguityCopy.title : midpoint?.title ?? props.archetype.name}</h1>
        {!ambiguous && !midpoint && <p className={styles.qualification}>{foundationLensSubtitle(props.lowDifferentiation ? [props.primaryFamily, props.runnerUpFamily] : [props.primaryFamily])}</p>}
        {!ambiguous && !midpoint && <p className={styles.qualification}>{heading.title}</p>}
        {(ambiguous ? ambiguityCopy.summary : props.payoff.interpretation.summary).split("\n\n").map(paragraph => <p key={paragraph} className={styles.frontispieceLead}>{paragraph}</p>)}
        <div className={styles.readingActions}>
          <a href={ambiguous ? "#dimensions" : "#nearest"} className="cta-primary print-hidden">Explore this result</a>
          {props.share}
        </div>
      </header></ResultReveal>
      <section className={styles.openingPayoff} aria-label="Immediate result payoff">
        {!ambiguous && <p className="result-scope">{midpoint?.summary ?? heading.lead}</p>}
        {midpoint && props.presentation.kind === "two-way-tie" && <p>{heading.lead}</p>}
        {ambiguous ? <p>{ambiguityCopy.candidates}</p> : <>
          <p>The first five scales compare explanations of world politics. The last two ask when to use an advantage and when justice can outweigh sovereignty.</p>
          <details><summary>Result code and form</summary>{midpoint && <p>Issued name: {props.archetype.name}. Its code assigns a direction even at the midpoint.</p>}<p aria-label={props.archetypeCodeSpeech}>{props.archetypeCode}</p><p>{props.archetypeCodeKey}</p><p>{heading.eyebrow}</p></details>
        </>}

      </section>

      <FoundationFriendCompare key={props.payload} payload={props.payload} locale="en" />
      <FoundationLocalEvidence payload={props.payload} showPairEvidence={!ambiguous} />
      {!props.legacy && props.resultTier === "core" && (
        <p className={styles.followUp}><span>Optional follow-up</span> <Link href={props.nextAction.href}>{props.nextAction.label}</Link></p>
      )}
      <section id="dimensions" className={styles.evidenceSection}><FoundationDimensionSummary scores={props.presentation.dimensionScores} /></section>
      <div className={styles.storyBody}>
        <div
          className={styles.chapters}
          data-foundation-sticky-region
          role="group"
          aria-label="Scroll-led result chapters"
        >
          {visibleChapters.map((chapter, index) => (
            <StoryChapter key={chapter.id} {...chapter} number={String(index + 1).padStart(2, "0")} />
          ))}
        </div>
      </div>

      <ProfileMethodCallout />
      <footer className={styles.footer}>
        <div>
          <p className={styles.sectionLabel}>Continue from this result</p>
          <h2>{ambiguous ? "Review your positions or explore another question" : "Would you make the same call in a case?"}</h2>
        </div>
        <div className={`${styles.actions} print-hidden`}>
          <Link href={props.nextAction.href} className="cta-primary">
            {props.nextAction.label}
          </Link>
          <Link href="/profile" className="cta-secondary">
            View Profile
          </Link>
          <Link href="/decisions/who-gets-to-verify" className="cta-secondary">Try a decision exercise</Link>
          <Link href="/perspectives" className="cta-secondary">
            Open Perspective Runs
          </Link>
          <Link href="/modules" className="cta-secondary">
            Security and Technology
          </Link>
        </div>
        <p className={styles.visualNote}>{props.nextAction.reason}</p>
        <div className={styles.utility}>{props.utility}</div>
      </footer>
    </article>
  )
}

function StoryChapter({
  id,
  number,
  title,
  copy,
  visualLabel,
  renderVisual,
}: StoryChapterDefinition) {
  const headingId = `foundation-story-chapter-${number}`
  if (id === "evidence") return <section id={id} className={styles.evidenceSection} data-foundation-story-chapter={id}>{renderVisual()}</section>

  return (
    <section
      id={id}
      className={styles.chapter}
      aria-labelledby={headingId}
      data-foundation-story-chapter={id}
    >
      <div className={styles.chapterCopy}>
        <h2 id={headingId} className={styles.chapterTitle}>{title}</h2>
        {copy}
      </div>
      <div className={styles.inlineVisual} data-foundation-chapter-visual>
        <p className={styles.visualLabel}>{visualLabel}</p>
        {renderVisual()}
      </div>
    </section>
  )
}

type StoryChapterDefinition = {
  id: string
  number: string
  title: string
  copy: ReactNode
  visualLabel: string
  renderVisual: () => ReactNode
}

function ContributionView({
  rows,
  primaryLabel,
  runnerUpLabel,
  unavailable,
}: {
  rows: FoundationContributionRow[]
  primaryLabel: string
  runnerUpLabel: string
  unavailable: "legacy" | "unavailable" | null
}) {
  if (unavailable === "legacy") {
    return (
      <p className={styles.visualNote} data-contribution-status="legacy-unavailable">
        The dimension-by-dimension terms cannot be shown for this link. The
        positions above still apply.
      </p>
    )
  }
  if (unavailable === "unavailable") {
    return (
      <p className={styles.visualNote} data-contribution-status="unavailable">
        The dimension-by-dimension terms are not available for this result.
      </p>
    )
  }

  const maxMagnitude = Math.max(
    ...rows.map((row) => Math.abs(row.signedContribution)),
    Number.EPSILON,
  )

  return (
    <>
      <div className={styles.scaleEnds} data-contribution-endpoints><span>← {runnerUpLabel}</span><span>{primaryLabel} →</span></div>
      <ol className={styles.contributionList}>
        {rows.map((row) => {
          const magnitude = Math.abs(row.signedContribution) / maxMagnitude
          const signedValue = formatFoundationContribution(row.signedContribution)
          const sign = row.signedContribution >= 0 ? "positive" : "negative"
          const contributionStyle = {
            "--contribution-size": magnitude,
          } as CSSProperties

          return (
            <li key={row.dimension} className={styles.contributionRow}>
              <span className={styles.contributionLabel}>
                {dimensionLabels[row.dimension]}
              </span>
              <span className={styles.contributionTrack} aria-hidden="true">
                <span
                  className={styles.contributionFill}
                  data-sign={sign}
                  style={contributionStyle}
                />
              </span>
              <span
                className={styles.contributionValue}
                aria-label={`${dimensionLabels[row.dimension]} contribution ${signedValue}`}
              >
                {signedValue}
              </span>
            </li>
          )
        })}
      </ol>
      <p className={styles.visualNote}>
        Positive values favor {primaryLabel}. Negative values favor {runnerUpLabel}. Values are rounded to two decimals.
      </p>
    </>
  )
}

function ArchetypeMatrix({
  primaryCode,
  runnerCode,
}: {
  primaryCode: PureArchetypeCode | null
  runnerCode: PureArchetypeCode | null
}) {
  const rows = ["+", "-"] as const

  return (
    <div
      className={styles.matrixScroll}
      role="region"
      aria-label="Registered Foundation interpretation matrix"
      tabIndex={0}
    >
      <table className={styles.matrix}>
        <caption className="sr-only">
          Eight registered interpretations by modeled tradition and restraint posture
        </caption>
        <thead>
          <tr>
            <th scope="col">Posture</th>
            <th scope="col">Power</th>
            <th scope="col">Rules</th>
            <th scope="col">Meaning</th>
            <th scope="col">Structure</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((posture) => (
            <tr key={posture}>
              <th scope="row">
                {posture === "+" ? "Applying advantage" : "Restraint"}
              </th>
              {ARCHETYPE_MATRIX_CELLS
                .filter((cell) => cell.posture === posture)
                .map((cell) => {
                  const active = cell.archetypeCode === primaryCode
                    ? "primary"
                    : cell.archetypeCode === runnerCode
                      ? "runner"
                      : undefined

                  return (
                    <td key={cell.archetypeCode} data-active={active}>
                      <span className={styles.matrixCode}>{cell.archetypeCode}</span>
                      <span className={styles.matrixName}>{cell.archetype.name}</span>
                    </td>
                  )
                })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CasePanel({ pressureCase }: { pressureCase: PressureCase }) {
  return (
    <article className={styles.casePanel}>
      <div>
        <p className={styles.caseMeta}>{pressureCase.theme}</p>
        <h3>{pressureCase.title}</h3>
      </div>
      <p className={styles.caseQuestion}>{pressureCase.question}</p>
      <p className={styles.caseReason}>{pressureCase.reason}</p>
      {pressureCase.href ? (
        <Link href={pressureCase.href} className="cta-secondary">
          Read the case record
        </Link>
      ) : null}
    </article>
  )
}

function matrixCode(
  family: FamilyKey,
  archetype: Archetype | BlendArchetype,
): PureArchetypeCode {
  return `${lensFromFamily(family)}${archetype.posture}` as PureArchetypeCode
}
