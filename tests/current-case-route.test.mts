import test from "node:test"
import assert from "node:assert/strict"
import { currentCaseCatalog, getPublishedCurrentCaseBySlug } from "@/lib/current-cases/catalog"
import { getCurrentCaseDestination, getCurrentCaseEntry } from "@/lib/current-cases/routes"
import { getPublishedZhHansCurrentCases } from "@/lib/current-cases/zh-hans"

const slug = "brazil-aircraft-tariff-decision"

test("home and /current feature the aircraft decision through its inclusive UTC deadline", () => {
  for (const locale of ["en", "zh-Hans"] as const) {
    const prefix = locale === "en" ? "" : "/zh"
    for (const date of ["2026-12-09", new Date("2026-12-30T23:59:59Z")]) {
      const options = { referenceDate: date }
      assert.equal(getCurrentCaseDestination(locale, currentCaseCatalog, options), `${prefix}/cases/${slug}`)
      const entry = getCurrentCaseEntry(locale, currentCaseCatalog, options)
      assert.equal(entry.href, `/cases/${slug}`)
      assert.match(entry.label, locale === "en" ? /aircraft/ : /飞机/)
    }
    for (const date of ["2026-12-08", new Date("2026-12-31T00:00:00Z")]) {
      const options = { referenceDate: date }
      assert.equal(getCurrentCaseDestination(locale, currentCaseCatalog, options), `${prefix}/cases`)
      assert.match(getCurrentCaseEntry(locale, currentCaseCatalog, options).label, locale === "en" ? /archive/ : /档案/)
    }
  }
  assert.ok(getPublishedCurrentCaseBySlug(slug))
})

test("the Chinese archive remains available until the matching case version has Chinese copy", () => {
  const active = getPublishedCurrentCaseBySlug(slug)
  assert.ok(active)
  const revised = { ...active, version: active.version + 1 }
  const catalog = currentCaseCatalog.map(record => record.id === active.id ? revised : record)
  const options = { referenceDate: active.asOf }
  assert.equal(getCurrentCaseDestination("en", catalog, options), `/cases/${slug}`)
  assert.equal(getCurrentCaseDestination("zh-Hans", catalog, options), "/zh/cases")
  assert.ok(getPublishedZhHansCurrentCases(catalog).every(record => record.id !== active.id))
  assert.ok(getPublishedZhHansCurrentCases(catalog).some(record => record.slug === "us-brazil-section-301-tariffs"))
})
