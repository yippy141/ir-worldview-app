"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { currentCaseContent } from "@/content/locales/current-cases"
import { publicPath } from "@/i18n/paths"
import type { Locale } from "@/i18n/routing"
import { describeCurrentCaseMovement, type CaseJudgmentRecord } from "@/lib/current-cases/presentation"
import {
  getCurrentCaseDraft,
  isDraftForCurrentCase,
  isResponseForCurrentCase,
  loadCurrentCaseResponseStore,
} from "@/lib/current-cases/response-store"
import type { CurrentCaseResponseStore } from "@/lib/current-cases/types"
import styles from "@/components/current-case/current-case.module.css"

export function CurrentJudgmentsSection({ locale, records }: {
  locale: Locale
  records: readonly CaseJudgmentRecord[]
}) {
  const [store, setStore] = useState<CurrentCaseResponseStore | null>()
  const { archive, flow } = currentCaseContent(locale)
  const copy = archive.judgments

  useEffect(() => {
    function read() {
      try {
        setStore(loadCurrentCaseResponseStore())
      } catch {
        setStore(null)
      }
    }
    read()
    window.addEventListener("storage", read)
    return () => window.removeEventListener("storage", read)
  }, [])

  if (store === undefined) return null
  const judgments = records
    .flatMap((record) =>
      (store?.responses[record.id] ?? [])
        .filter((response) => isResponseForCurrentCase(response, record))
        .map((response) => ({ record, response })),
    )
    .sort((left, right) => right.response.completedAt.localeCompare(left.response.completedAt))
  const drafts = records.flatMap((record) => {
    const draft = store && getCurrentCaseDraft(store, record.id)
    return draft && draft.step !== "brief" && isDraftForCurrentCase(draft, record)
      ? [{ record, draft }]
      : []
  })

  return (
    <section className={styles.profileSection} aria-labelledby="current-judgments-heading">
      <div className={styles.profileSectionHeader}>
        <div>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 id="current-judgments-heading">{copy.title}</h2>
        </div>
        <Link href={publicPath(locale, "/cases")}>{copy.browse}</Link>
      </div>
      <p className={styles.profileSectionIntro}>
        {copy.intro}
      </p>

      {judgments.length === 0 && drafts.length === 0 ? (
        <p className={styles.profileEmpty}>
          {store ? copy.empty : copy.unavailable}
        </p>
      ) : (
        <ul className={styles.judgmentList}>
          {drafts.map(({ record, draft }) => (
            <li key={`draft-${record.id}`} className={styles.judgmentRow}>
              <div>
                <p className={styles.judgmentMeta}>{copy.draftStep(flow.steps[draft.step])}</p>
                <h3>{record.title}</h3>
                <p>{copy.saved}</p>
              </div>
              <Link href={publicPath(locale, `/cases/${record.slug}`)}>{archive.resume} →</Link>
            </li>
          ))}
          {judgments.map(({ record, response }) => (
            <li key={`${response.caseId}-${response.caseVersion}`} className={styles.judgmentRow}>
              <div>
                <p className={styles.judgmentMeta}>
                  {archive.completed(formatCompletionDate(response.completedAt, locale))} · {copy.version(response.caseVersion)}
                </p>
                <h3>{record.title}</h3>
                <p>{describeCurrentCaseMovement(record, response, locale)}</p>
              </div>
              <Link href={publicPath(locale, `/cases/${record.slug}`)}>{archive.review} →</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function formatCompletionDate(timestamp: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(timestamp))
}
