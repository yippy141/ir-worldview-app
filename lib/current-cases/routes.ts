import { publicPath } from "@/i18n/paths"
import type { Locale } from "@/i18n/routing"
import {
  currentCaseCatalog,
  getActivePublishedLaunchCurrentCase,
} from "@/lib/current-cases/catalog"
import type { CurrentCasePublicationValidationOptions } from "@/lib/current-cases/validation"
import { localizePublishedCurrentCases } from "@/lib/current-cases/zh-hans"

export function getCurrentCaseEntry(
  locale: Locale,
  catalog: readonly unknown[] = currentCaseCatalog,
  options: Pick<CurrentCasePublicationValidationOptions, "referenceDate"> = {},
) {
  const active = getActivePublishedLaunchCurrentCase(catalog, options)
  const record = active && locale === "zh-Hans" ? localizePublishedCurrentCases([active])[0] : active
  return record
    ? { href: `/cases/${record.slug}`, label: record.title }
    : { href: "/cases", label: locale === "zh-Hans" ? "浏览案例档案" : "Explore the case archive" }
}

export function getCurrentCaseDestination(
  locale: Locale,
  catalog: readonly unknown[] = currentCaseCatalog,
  options: Pick<CurrentCasePublicationValidationOptions, "referenceDate"> = {},
) {
  return publicPath(locale, getCurrentCaseEntry(locale, catalog, options).href)
}
