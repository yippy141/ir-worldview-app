"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { publicPath } from "@/i18n/paths"
import type { Locale } from "@/i18n/routing"
import {
  cancelFoundationComparison,
  FOUNDATION_COMPARISON_ANCHOR,
  pendingFoundationComparison,
  startFoundationComparison,
  takeFoundationComparison,
} from "@/lib/foundation-friend-comparison"
import { loadProfileStore } from "@/lib/profile-store"
import { FOUNDATION_FRIEND_COMPARISON_KEY, QUIZ_STORAGE_KEY } from "@/lib/storage-keys"

const FoundationComparisonReading = dynamic(() => import("./foundation-comparison-reading"))

type CompareState =
  | { kind: "closed" }
  | { kind: "offer" }
  | { kind: "unavailable" }
  | { kind: "expired" }
  | { kind: "reading"; linked: string; local: string; justCompleted: boolean }

export function FoundationFriendCompare({ payload, locale }: { payload: string; locale: Locale }) {
  const zh = locale === "zh-Hans"
  const router = useRouter()
  const trigger = useRef<HTMLButtonElement>(null)
  const offer = useRef<HTMLButtonElement>(null)
  const notice = useRef<HTMLParagraphElement>(null)
  const [state, setState] = useState<CompareState>({ kind: "closed" })

  useEffect(() => {
    if (window.location.hash !== `#${FOUNDATION_COMPARISON_ANCHOR}`) return
    const timer = window.setTimeout(() => {
      const linked = takeFoundationComparison(payload)
      setState(linked
        ? { kind: "reading", linked, local: payload, justCompleted: true }
        : { kind: "expired" })
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [payload])

  useEffect(() => {
    if (state.kind === "offer") offer.current?.focus()
    if (state.kind === "unavailable" || state.kind === "expired") notice.current?.focus()
  }, [state.kind])

  function open() {
    const local = loadProfileStore(locale).foundation?.payload
    setState(local
      ? { kind: "reading", linked: payload, local, justCompleted: false }
      : { kind: "offer" })
  }

  function beginQuiz() {
    // Quiz and review share the draft through local storage. Test access before navigating.
    try {
      const storage = window.localStorage
      storage.getItem(QUIZ_STORAGE_KEY)
      // The actual invitation lives only in session storage. The empty probe carries no result.
      storage.setItem(FOUNDATION_FRIEND_COMPARISON_KEY, "")
      storage.removeItem(FOUNDATION_FRIEND_COMPARISON_KEY)
    } catch {
      setState({ kind: "unavailable" })
      return
    }
    if (!startFoundationComparison(payload)) {
      setState({ kind: "unavailable" })
      return
    }
    router.push(publicPath(locale, "/quiz"))
  }

  function close() {
    if (pendingFoundationComparison()?.linked === payload) cancelFoundationComparison()
    setState({ kind: "closed" })
    requestAnimationFrame(() => trigger.current?.focus())
  }

  return <div className="stack-sm print-hidden" id={FOUNDATION_COMPARISON_ANCHOR}>
    {state.kind === "closed" && <button type="button" className="connected-text-button" ref={trigger} onClick={open}>
      {zh ? "比较基础问卷结果" : "Compare Foundation results"}
    </button>}
    {state.kind === "offer" && <>
      <p>{zh ? "在此浏览器完成自己的基础问卷，即可与链接里的结果比较。如果之前已经作答，可以从上次停下的地方继续，再复核答案。" : "Complete Foundation here to compare the two results. You can pick up a saved draft and review your answers first."}</p>
      <button type="button" className="cta-secondary" ref={offer} onClick={beginQuiz}>{zh ? "作答并比较" : "Take Foundation to compare"}</button>
    </>}
    {state.kind === "reading" && <FoundationComparisonReading linked={state.linked} local={state.local} justCompleted={state.justCompleted} locale={locale} />}
    {(state.kind === "expired" || state.kind === "unavailable") && <p role="status" tabIndex={-1} ref={notice}>
      {state.kind === "expired"
        ? zh ? "此标签页无法恢复之前的比较。请重新打开收到的链接，再与本浏览器保存的结果比较。" : "This tab couldn’t recover the comparison. Reopen the received link to compare it with the result saved here."
        : zh ? "此浏览器无法保留比较所需的数据。请保留收到的链接，在允许保存问卷的浏览器中完成作答后重新打开。" : "This browser couldn’t keep the comparison. Keep the received link and reopen it after completing Foundation in a browser that can save your answers."}
      {" "}<Link href="/compare" hrefLang="en">{zh ? "手动粘贴两个结果链接（英文）" : "Compare two links manually"}</Link>
    </p>}
    {state.kind !== "closed" && <button type="button" className="connected-text-button" onClick={close}>{zh ? "关闭比较" : "Close comparison"}</button>}
  </div>
}
