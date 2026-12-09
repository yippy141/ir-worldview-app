import { resolveAiPayload } from "@/lib/ai-governance-share"
import { aiResultLead } from "@/lib/results/ai-result-lead"
import { ambiguousFoundationCopy, foundationMidpointCopy } from "@/lib/results/foundation-result-heading"
import { foundationTraditionDescription } from "@/lib/foundation-social-copy"
import type { Locale } from "@/i18n/routing"
import { chineseShellContent } from "@/content/locales/zh-Hans"
import {
  getPerspectiveDefinition,
  isPerspectiveId,
} from "@/lib/perspectives/catalog"
import { dimensionLabels } from "@/lib/quiz-schema"
import { foundationIdentityTitle, resolveFoundationIdentityFromSnapshot } from "@/lib/profile-foundation-identity"
import type { ModuleSnapshot, ProfileStore } from "@/lib/profile-store"
import type { DimensionKey } from "@/lib/types"
import { zhHansProfileRecordsUi } from "@/content/locales/zh-Hans/profile-records"
import { formatArchetypeDisplayCode } from "@/lib/archetype-display"
import { traditionNounLabel } from "@/lib/worldview-config"

const ZH_SHARE = chineseShellContent.profileShare

export type LocalizedProfileShareView = {
  locale: Locale
  eyebrow: string
  title: string
  intro: string
  foundation: {
    heading: string
    qualification: string | null
    ambiguous: boolean
    archetypeName: string
    archetypeCode: string
    familyLabel: string
    runnerUpLabel: string
    modifiers: string[]
    summary: string
    dimensions: Array<{ key: DimensionKey; label: string; score: number }>
  } | null
  modules: Array<{ slug: ModuleSnapshot["slug"]; title: string; summary: string }>
  ai: { title: string; label: string; summary: string } | null
  perspectives: Array<{ id: string; label: string }>
  provenanceNotice: string | null
}

export function buildLocalizedProfileShareView(
  profile: ProfileStore,
  locale: Locale,
  options: { preserveUnavailableFoundation?: boolean } = {},
): LocalizedProfileShareView | null {
  const foundation = profile.foundation
  if (!foundation && !options.preserveUnavailableFoundation) return null
  const foundationIdentity = foundation
    ? resolveFoundationIdentityFromSnapshot(foundation)
    : null
  const midpoint = foundationMidpointCopy(foundationIdentity?.presentation, locale)
  const zh = locale === "zh-Hans"
  const unavailable = zhHansProfileRecordsUi.unavailableFoundation
  const origins = profileOriginCohorts(profile)
  return {
    locale,
    eyebrow: foundationIdentity
      ? zh
        ? ZH_SHARE.eyebrow
        : "Shared Foundation profile"
      : zh
        ? unavailable.eyebrow
        : "Shared profile unavailable",
    title: foundationIdentity
      ? zh
        ? ZH_SHARE.title(foundationIdentityTitle(foundationIdentity, locale))
        : foundationIdentityTitle(foundationIdentity, locale)
      : zh
        ? unavailable.title
        : "Foundation result unavailable",
    intro: midpoint?.summary ?? (foundationIdentity
      ? zh
        ? ZH_SHARE.intro
        : foundationIdentity.presentation.showArchetype ? foundationTraditionDescription(foundationIdentity.archetype, foundationIdentity.presentation) : ambiguousFoundationCopy(foundationIdentity.presentation, locale).summary
      : zh
        ? unavailable.body
        : "This Profile’s Foundation payload could not be resolved, so no Foundation interpretation can be shown. The saved result remains unchanged."),
    foundation: foundationIdentity
      ? buildLocalizedFoundationView(foundationIdentity, zh)
      : null,
    modules: Object.values(profile.modules).flatMap((snapshot) =>
      snapshot
        ? [{
            slug: snapshot.slug,
            title: zh
              ? ZH_SHARE.moduleLabels[snapshot.slug]
              : snapshot.title,
            summary: zh
              ? ZH_SHARE.moduleSummary
              : snapshot.summary,
          }]
        : [],
    ),
    ai: localizedAiShare(profile.aiGovernance, locale),
    perspectives: profile.perspectiveRuns.map((run) => ({
      id: run.id,
      label: zh
        ? isPerspectiveId(run.perspectiveId)
          ? ZH_SHARE.perspectiveLabels[run.perspectiveId]
          : zhHansProfileRecordsUi.report.perspectiveUnavailable
        : getPerspectiveDefinition(run.perspectiveId)?.label ?? run.perspectiveLabel,
    })),
    provenanceNotice: origins.size > 1
      ? zh
        ? ZH_SHARE.provenanceNotice
        : "This profile contains completions from different locale or copy versions. They may be viewed together, but are not presented as research-equivalent measurements."
      : null,
  }
}

function localizedAiShare(snapshot: ProfileStore["aiGovernance"], locale: Locale): LocalizedProfileShareView["ai"] {
  if (!snapshot) return null
  if (locale === "en") return { title: "AI governance", label: snapshot.archetypeLabel, summary: snapshot.summary }

  const resolved = resolveAiPayload(snapshot.payload)
  const lead = resolved && aiResultLead(resolved)
  let label: string = ZH_SHARE.aiLabels[snapshot.archetypeKey]
  let summary: string = ZH_SHARE.aiSummary
  if (lead?.tied) {
    label = `${lead.keys.length} 种解读并列`
    summary = `按链接中保存的分数，${lead.keys.map(key => ZH_SHARE.aiLabels[key]).join("、")}并列第一。`
  } else if (lead && !lead.savedLeads) {
    summary = `以上为原结果的名称。按链接中保留的小数计算，得分最高的是「${ZH_SHARE.aiLabels[lead.keys[0]]}」。`
  }
  return { title: ZH_SHARE.aiTitle, label, summary }
}

function buildLocalizedFoundationView(
  foundationIdentity: NonNullable<
    ReturnType<typeof resolveFoundationIdentityFromSnapshot>
  >,
  zh: boolean,
): NonNullable<LocalizedProfileShareView["foundation"]> {
  const { archetype: foundationArchetype, result: foundationResult } =
    foundationIdentity
  const familyLabel = zh
    ? ZH_SHARE.familyLabels[foundationResult.familyKey]
    : traditionNounLabel(foundationResult.familyKey)
  const runnerUpLabel = zh
    ? ZH_SHARE.familyLabels[foundationResult.runnerUpKey]
    : traditionNounLabel(foundationResult.runnerUpKey)

  const midpoint = foundationMidpointCopy(foundationIdentity.presentation, zh ? "zh-Hans" : "en")
  const ambiguous = !foundationIdentity.presentation.showArchetype
  const ambiguityCopy = ambiguousFoundationCopy(foundationIdentity.presentation, zh ? "zh-Hans" : "en")
  return {
    ambiguous,
    qualification: ambiguous ? ambiguityCopy.qualification : null,
    heading: zh ? ZH_SHARE.foundationHeading : "Foundation",
    archetypeName: foundationIdentityTitle(foundationIdentity, zh ? "zh-Hans" : "en"),
    archetypeCode: ambiguous || midpoint ? "" : formatArchetypeDisplayCode(foundationArchetype.code),
    familyLabel: ambiguous ? ambiguityCopy.candidates : familyLabel,
    runnerUpLabel: ambiguous ? "" : runnerUpLabel,
    modifiers: ambiguous ? [] : [
      zh
        ? ZH_SHARE.strategyLabels[foundationResult.strategyModifier]
        : foundationResult.strategyModifier,
      zh
        ? ZH_SHARE.normativeLabels[foundationResult.normativeModifier]
        : foundationResult.normativeModifier,
    ],
    summary: midpoint?.summary ?? (ambiguous ? ambiguityCopy.summary : zh
      ? ZH_SHARE.foundationSummary(familyLabel, runnerUpLabel)
      : foundationTraditionDescription(foundationArchetype, foundationIdentity.presentation)),
    dimensions: (Object.keys(dimensionLabels) as DimensionKey[]).map(
      (key) => ({
        key,
        label: zh
          ? chineseShellContent.methods.dimensions[key].heading
          : dimensionLabels[key],
        score: foundationResult.dimensionScores[key],
      }),
    ),
  }
}

function profileOriginCohorts(profile: ProfileStore) {
  const records = [
    ...(profile.foundation ? [profile.foundation] : []),
    ...Object.values(profile.modules).filter(
      (record): record is ModuleSnapshot => Boolean(record),
    ),
    ...(profile.aiGovernance ? [profile.aiGovernance] : []),
    ...profile.perspectiveRuns,
  ]
  return new Set(
    records.map((record) => `${record.locale}:${record.localeCopyVersion}`),
  )
}
