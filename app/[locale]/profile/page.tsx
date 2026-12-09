import { CurrentJudgmentsSection } from "@/components/profile/current-judgments-section"
import { toCaseJudgmentRecord } from "@/lib/current-cases/presentation"
import { getPublishedZhHansCurrentCases, toZhHansCurrentCasePublicRecord } from "@/lib/current-cases/zh-hans"
import type { Metadata } from "next"
import { ZhHansProfileDashboard } from "@/components/profile/zh-hans-profile-dashboard"
import { zhHansProfileRecordsUi } from "@/content/locales/zh-Hans/profile-records"
import { createDynamicLocalizedMetadata } from "@/i18n/metadata"

export const metadata: Metadata = createDynamicLocalizedMetadata(
  "zh-Hans",
  "/profile",
  zhHansProfileRecordsUi.metadata,
)

export default function ChineseProfilePage() {
  const cases = getPublishedZhHansCurrentCases().map(record => toCaseJudgmentRecord(toZhHansCurrentCasePublicRecord(record)))
  return (
    <div className="wide-container">
      <ZhHansProfileDashboard />
      <CurrentJudgmentsSection locale="zh-Hans" records={cases} />
    </div>
  )
}
