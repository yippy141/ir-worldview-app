"use client"

import { useEffect, useState } from "react"
import type { Locale } from "@/i18n/routing"
import { cancelFoundationComparison, pendingFoundationComparison } from "@/lib/foundation-friend-comparison"

export function FoundationComparisonPending({ locale, onChange }: { locale: Locale; onChange?: (pending: boolean) => void }) {
  const zh = locale === "zh-Hans"
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const invite = pendingFoundationComparison()
      const pending = Boolean(invite && !invite.completed)
      setVisible(pending)
      onChange?.(pending)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [onChange])

  if (!visible) return null
  return <aside className="stack-xs" aria-label={zh ? "结果比较" : "Result comparison"}>
    <p>{zh ? "复核作答并生成结果后，即可在此标签页与收到的结果比较。" : "After you review your answers and generate your result, this tab will compare it with the linked result."}</p>
    <button type="button" className="connected-text-button" onClick={() => {
      if (cancelFoundationComparison()) {
        setVisible(false)
        onChange?.(false)
      } else setError(true)
    }}>{zh ? "继续作答，取消比较" : "Continue without comparing"}</button>
    {error && <p role="status">{zh ? "浏览器未能取消比较。你仍可继续作答。" : "The browser couldn’t clear the comparison. You can still continue answering."}</p>}
  </aside>
}
