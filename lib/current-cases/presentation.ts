import { currentCaseContent } from "@/content/locales/current-cases"
import type { Locale } from "@/i18n/routing"
import type {
  CompletedCurrentCaseResponse,
  CurrentCase,
  CurrentCaseCategory,
  CurrentCaseConfidence,
  CurrentCaseSourceKind,
} from "@/lib/current-cases/types"

export type CurrentCasePublicRecord = Omit<
  CurrentCase,
  "disputes" | "sensitiveWording" | "correctionRisks" | "editorialMemo" | "editorialReview"
>

export const CURRENT_CASE_CATEGORY_LABELS: Record<CurrentCaseCategory, string> = {
  security: "Security",
  "economic-statecraft": "Economic statecraft",
  "institutions-and-governance": "Institutions and governance",
}

export const CURRENT_CASE_SOURCE_KIND_LABELS: Record<CurrentCaseSourceKind, string> = {
  primary: "Primary source",
  "authoritative-research": "Authoritative research",
  "high-quality-reporting": "High-quality reporting",
}

export const CURRENT_CASE_CONFIDENCE_LABELS: Record<CurrentCaseConfidence, string> = {
  1: "Very unsure",
  2: "Somewhat unsure",
  3: "Mixed",
  4: "Fairly sure",
  5: "Very sure",
}

export function formatCurrentCaseDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`))
}

export function toCurrentCasePublicRecord(record: CurrentCase): CurrentCasePublicRecord {
  const {
    disputes: _disputes,
    sensitiveWording: _sensitiveWording,
    correctionRisks: _correctionRisks,
    editorialMemo: _editorialMemo,
    editorialReview: _editorialReview,
    ...publicRecord
  } = record
  return publicRecord
}

/** Only these public fields are needed to reopen a local case judgment in Profile. */
export function toCaseJudgmentRecord(record: CurrentCasePublicRecord) {
  return {
    id: record.id,
    slug: record.slug,
    version: record.version,
    title: record.title,
    decision: { options: record.decision.options.map(({ id, label }) => ({ id, label })) },
    reasoningTags: record.reasoningTags.map(({ id }) => ({ id })),
    worldviewReadings: record.worldviewReadings.map(({ profileId }) => ({ profileId })),
  }
}

export type CaseJudgmentRecord = ReturnType<typeof toCaseJudgmentRecord>

export function getCurrentCaseOption<Option extends { id: string; label: string }>(
  record: { decision: { options: readonly Option[] } },
  optionId: string,
) {
  return record.decision.options.find((option) => option.id === optionId) ?? null
}

export function describeCurrentCaseMovement(
  record: Pick<CaseJudgmentRecord, "decision">,
  response: CompletedCurrentCaseResponse,
  locale: Locale = "en",
) {
  const copy = currentCaseContent(locale).flow
  const initial = getCurrentCaseOption(record, response.initialOptionId)?.label ?? response.initialOptionId
  const final = getCurrentCaseOption(record, response.selectedOptionId)?.label ?? response.selectedOptionId

  if (response.initialOptionId !== response.selectedOptionId) {
    return copy.movementChanged(
      initial,
      final,
      response.initialConfidence,
      response.confidence,
    )
  }

  if (response.initialConfidence !== response.confidence) {
    return copy.movementConfidenceChanged(
      final,
      response.initialConfidence,
      response.confidence,
    )
  }

  return copy.movementUnchanged(final, response.confidence)
}
