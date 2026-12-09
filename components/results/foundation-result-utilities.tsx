"use client"

import { useRouter } from "next/navigation"
import { publicPath } from "@/i18n/paths"
import type { Locale } from "@/i18n/routing"
import { QUIZ_STORAGE_KEY, notifyQuizSessionUpdated } from "@/lib/quiz-session"

export function FoundationResultUtilities({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter()

  function retake() {
    try {
      window.localStorage.removeItem(QUIZ_STORAGE_KEY)
    } catch {
      // Storage can be unavailable even when this shared result is readable.
    }
    notifyQuizSessionUpdated()
    router.push(publicPath(locale, "/quiz"))
  }

  return (
    <div className="row gap-sm print-hidden wrap">
      <button type="button" className="secondary-button" onClick={() => window.print()}>
        {locale === "en" ? "Save as PDF" : "打印或存为 PDF"}
      </button>
      <button type="button" className="secondary-button" onClick={retake}>
        {locale === "en" ? "Retake the Foundation questionnaire" : "重新完成基础问卷"}
      </button>
    </div>
  )
}
