"use client"

import { useEffect, useMemo, useRef } from "react"
import Link from "next/link"
import { publicPath } from "@/i18n/paths"
import type { Locale } from "@/i18n/routing"
import type { DimensionKey } from "@/lib/types"
import { evidenceFromToken } from "@/lib/connected/evidence"
import { buildEvidenceComparison } from "@/lib/profile-compare"
import { zhHansFoundationDimensionPoles, zhHansFoundationQuizUi } from "@/content/locales/zh-Hans/foundation-ui"

const discussionZh: Record<DimensionKey, string> = {
  securityCompetition: "在什么条件下，长期合作能改变两国的竞争关系？",
  institutions: "一个强国在什么情况下会接受让自己付出代价的制度约束？",
  domesticFilters: "两个国家面临相似的外部压力时，什么样的国内差异会使它们作出不同选择？",
  normsIdentity: "即使物质收益不变，获得平等承认会改变一个国家的诉求吗？",
  politicalEconomy: "如果一个国家依赖单一供应方，它还有哪些外交选择？",
  restraint: "追求进一步优势要付出多大的代价，你才会主张收手？",
  orderJustice: "在什么情况下，防止不公可以成为干预他国内政的理由？",
}

export default function FoundationComparisonReading({ linked, local, justCompleted, locale }: {
  linked: string; local: string; justCompleted: boolean; locale: Locale
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const comparison = useMemo(() => {
    const left = evidenceFromToken("foundation", linked)
    const right = evidenceFromToken("foundation", local, undefined, "local")
    if (!left || !right) return null
    return buildEvidenceComparison({ foundation: left }, { foundation: right })[0]
  }, [linked, local])
  useEffect(() => { heading.current?.focus() }, [])
  const zh = locale === "zh-Hans"
  if (!comparison) return <p role="status">{zh ? "无法读取其中一份结果。请重新打开原链接。" : "One result couldn’t be read. Reopen its original link."}</p>

  const sourceLabel = zh ? "链接里的结果" : "Result from the link"
  const localLabel = justCompleted
    ? zh ? "刚完成的结果" : "Result you just completed"
    : zh ? "本浏览器保存的结果" : "Result saved in this browser"
  const label = (key: string) => zhHansFoundationQuizUi.dimensionLabels[key as DimensionKey]
  const titleZh = {
    identical: "七个维度的分数全部相同。你们仍可能出于不同理由作出选择。",
    small: "这两份结果的分数很接近。仅凭这些细微差异，很难判断双方是否有实质分歧。",
    different: comparison.largest.length > 1
      ? `${comparison.largest.map(row => label(row.key)).join("、")}并列为分差最大的维度。`
      : `分差最大的维度是${comparison.largest.map(row => label(row.key)).join("")}。`,
    withheld: comparison.comparability.status === "incompatible"
      ? "这两份结果的问卷形式、语言或版本不同，宜分别阅读。"
      : "其中一份结果缺少问卷形式、语言或版本记录，无法直接比较分数。",
  }
  const promptZh = comparison.state === "different"
    ? comparison.largest.map(row => discussionZh[row.key as DimensionKey]).join(" ")
    : comparison.state === "withheld"
      ? "请各自选一道记得的题目，说说什么条件会让你改变想法。"
      : "哪道题对你们各自最重要？作出选择时，你们考虑的理由相同吗？"

  return <section className="comparison-output stack-sm" data-friend-comparison={comparison.state} aria-labelledby="friend-comparison-heading">
    <h2 id="friend-comparison-heading" ref={heading} tabIndex={-1}>{zh ? "两份基础问卷结果" : "Two Foundation results"}</h2>
    <p>{zh ? titleZh[comparison.state] : comparison.summary}</p>
    {linked === local && !justCompleted && <p>{zh ? "打开的链接与此浏览器保存的链接相同。若要对照另一份结果，请打开对方的链接。" : "The opened link matches the one saved in this browser. To bring in a different result, open the other person’s link."}</p>}
    {comparison.largest.length > 0 && <ul className="friend-comparison-gaps">
      {comparison.largest.map(row => {
        const poles = zh ? zhHansFoundationDimensionPoles[row.key as DimensionKey] : row.poles
        return <li key={row.key}>
          <strong>{zh ? label(row.key) : row.label}</strong>
          <span>{sourceLabel} · {row.left} / 7</span>
          <span>{localLabel} · {row.right} / 7</span>
          {poles && <span className="friend-comparison-scale">1 · {poles.low} / 7 · {poles.high}</span>}
        </li>
      })}
    </ul>}
    {comparison.state === "withheld" && <p>
      <Link prefetch={false} href={publicPath(locale, `/results/${linked}`)}>{sourceLabel}</Link>
      {" · "}
      <Link prefetch={false} href={publicPath(locale, `/results/${local}`)}>{localLabel}</Link>
    </p>}
    <p>{zh ? promptZh : comparison.prompt}</p>
    {comparison.rows.length > 0 && <details>
      <summary>{zh ? "查看七个维度的分数" : "See the seven dimension scores"}</summary>
      <table className="comparison-table">
        <caption>{zh ? "分数范围为 1 至 7。每行给出两个端点的含义。" : "Each scale runs from 1 to 7. Its endpoints are listed beside the dimension."}</caption>
        <thead><tr><th scope="col">{zh ? "维度" : "Dimension"}</th><th scope="col">{sourceLabel}</th><th scope="col">{localLabel}</th></tr></thead>
        <tbody>{comparison.rows.map(row => {
          const poles = zh ? zhHansFoundationDimensionPoles[row.key as DimensionKey] : row.poles
          return <tr key={row.key}>
            <th scope="row">{zh ? label(row.key) : row.label}{poles && <span>1 · {poles.low} / 7 · {poles.high}</span>}</th>
            <td>{row.left}</td><td>{row.right}</td>
          </tr>
        })}</tbody>
      </table>
    </details>}
  </section>
}
