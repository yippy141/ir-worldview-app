"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import type { Locale } from "@/i18n/routing"
import { copyText } from "@/lib/clipboard"

type Props = {
  shareUrl: string
  title: string
  text: string
  locale?: Locale
}

const labels = {
  en: {
    share: "Share result",
    copy: "Copy share link",
    copied: "Link copied",
    error: "Copy unavailable",
    manual: "Share link",
  },
  "zh-Hans": {
    share: "分享结果",
    copy: "复制分享链接",
    copied: "链接已复制",
    error: "无法自动复制",
    manual: "分享链接",
  },
} as const

export function ResultCardHeroShare({ shareUrl, title, text, locale = "en" }: Props) {
  const copy = labels[locale]
  const buttonRef = useRef<HTMLButtonElement>(null)
  const manualRef = useRef<HTMLInputElement>(null)
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle")
  const canNativeShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator.share === "function",
    () => false,
  )
  useEffect(() => {
    if (copyState === "error") manualRef.current?.focus({ preventScroll: true })
  }, [copyState])

  function resolveUrl(): string {
    if (typeof window === "undefined") return shareUrl
    if (/^https?:\/\//i.test(shareUrl)) return shareUrl
    return new URL(shareUrl, window.location.origin).toString()
  }

  async function copyLink() {
    const url = resolveUrl()
    const copied = await copyText(url)
    if (!copied) {
      setCopyState("error")
      manualRef.current?.focus({ preventScroll: true })
      return
    }
    setCopyState("copied")
    buttonRef.current?.focus({ preventScroll: true })
    setTimeout(() => setCopyState("idle"), 2500)
  }

  async function handleClick() {
    if (canNativeShare) {
      try {
        await navigator.share({ title, text, url: resolveUrl() })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return
      }
    }
    await copyLink()
  }

  const label = copyState === "copied"
    ? copy.copied
    : copyState === "error"
      ? copy.error
      : canNativeShare
        ? copy.share
        : copy.copy

  return (
    <div className="share-copy-control print-hidden">
      <button
        ref={buttonRef}
        type="button"
        className="result-card-hero__share"
        onClick={handleClick}
        aria-live="polite"
      >
        {label}
      </button>
      {copyState === "error" ? (
        <label className="share-copy-fallback">
          {copy.manual}
          <input
            ref={manualRef}
            type="text"
            readOnly
            value={resolveUrl()}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      ) : null}
    </div>
  )
}
