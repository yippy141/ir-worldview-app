import { aiPayloadToAxisScores, type ResolvedAiPayload } from "@/lib/ai-governance-share"
import type { AiArchetypeKey } from "@/lib/ai-governance-types"

export function aiResultLead(
  resolved: ResolvedAiPayload,
  scores = resolved.scoring.scoreArchetypes(aiPayloadToAxisScores(resolved.payload)),
) {
  const maximum = Math.max(...Object.values(scores))
  const keys = (Object.keys(scores) as AiArchetypeKey[]).filter(key => scores[key] === maximum)
  const labels = keys.map(key => resolved.scoring.archetypeLabels[key])
  const saved = resolved.scoring.archetypeLabels[resolved.payload.ak]
  const savedLeads = keys.includes(resolved.payload.ak)
  const tied = keys.length > 1
  const title = tied ? `${keys.length} co-leading AI readings` : savedLeads ? saved : `${saved} (saved reading)`
  const qualification = tied
    ? `${new Intl.ListFormat("en").format(labels)} share the highest score on the positions stored in this link.`
    : savedLeads ? null : `The original result named ${saved}. On the rounded positions stored in this link, ${labels[0]} scores highest.`
  return { keys, savedLeads, tied, title, qualification }
}
