import { expect, test, type Page } from "@playwright/test"
import { currentCaseContent } from "../content/locales/current-cases"
import { getCurrentCaseDestination, getCurrentCaseEntry } from "../lib/current-cases/routes"
import { getPublishedCurrentCaseBySlug, getPublishedCurrentCases } from "../lib/current-cases/catalog"
import {
  PROFILE_STORAGE_KEY,
  QUIZ_STORAGE_KEY,
  RESULT_HISTORY_STORAGE_KEY,
} from "../lib/storage-keys"
import profileStoreV5 from "../tests/fixtures/profile-store-v5.json"
import { getAtlasLitePattern } from "../lib/atlas-lite"
import { REFERENCE_PROFILE_CATALOG } from "../lib/reference-profiles/catalog"
import { getFoundationQuestionsForSet } from "../lib/quiz-schema"
import { encodePayload, resolveFoundationPayload } from "../lib/share"
import { getZhHansFoundationQuestionsForSet } from "../content/locales/zh-Hans/foundation-instrument"

const approvedPairs = [
  { en: "/about", zh: "/zh/about", heading: /看清你在外交政策问题上依赖哪些论证/ },
  { en: "/method", zh: "/zh/method", heading: "这项清单如何工作" },
  {
    en: "/privacy",
    zh: "/zh/privacy",
    heading: /原始答案与已保存的历史记录只保存在当前浏览器/,
  },
  { en: "/feedback", zh: "/zh/feedback", heading: "报告事实、隐私或安全问题。" },
  {
    en: "/beta",
    zh: "/zh/beta",
    heading: "帮助检验这项清单是否清楚、公平并具有实际用途。",
  },
  { en: "/cases", zh: "/zh/cases", heading: "研判当前案例" },
] as const

// Frozen tests/fixtures/profile-share-v3.json encoded with the shared codec.
const PROFILE_SHARE_V3_TOKEN =
  "eyJ2IjozLCJmIjp7InQiOjE3NTAwMDAwMDAwMDAsInAiOiJleUoySWpveUxDSmtjeUk2V3pRdU15dzFMamdzTkM0NUxEVXVNU3cwTGpjc05TNDBMRFV1TTEwc0ltWnJJam9pYVc1emRHbDBkWFJwYjI1aGJHbHpkQ0lzSW01cklqb2lZMjl1YzNSeWRXTjBhWFpwYzNRaUxDSnpiU0k2SWxKbGMzUnlZV2x1WlhJaUxDSnViU0k2SWxCc2RYSmhiR2x6ZENKOSIsImwiOiJlbiIsImN2IjoxfSwibXMiOltdLCJwdiI6MX0"

const FOUNDATION_SHARE_V3_TOKEN = encodePayload({
  v: 3,
  ds: [4.3, 5.8, 4.9, 5.1, 4.7, 5.4, 5.3],
  fk: "institutionalist",
  nk: "constructivist",
  sm: "Restrainer",
  nm: "Pluralist",
  iv: 3,
  sv: 1,
  cv: 1,
  cl: "zh-Hans",
})

async function settleVisualSnapshot(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        caret-color: transparent !important;
        transition: none !important;
      }
      nextjs-portal { display: none !important; }
    `,
  })
  await page.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo(0, 0)
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
}

test("approved English and Simplified Chinese route pairs remain distinct", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("link", { name: "Switch to Simplified Chinese" })).toBeVisible()

  await page.goto("/zh#menu")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(page.getByRole("heading", { name: "选择一个起点" })).toBeVisible()

  for (const pair of approvedPairs) {
    const englishResponse = await page.goto(pair.en)
    expect(englishResponse?.status(), pair.en).toBe(200)
    await expect(page.locator("html")).toHaveAttribute("lang", "en")

    const chineseResponse = await page.goto(pair.zh)
    expect(chineseResponse?.status(), pair.zh).toBe(200)
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
    await expect(page.getByRole("heading", { name: pair.heading })).toBeVisible()
  }

  await page.goto("/en/about")
  await expect(page).toHaveURL(/\/about$/)
})

test("internal zh-Hans paths redirect to the canonical public Chinese surface", async ({
  page,
}) => {
  await page.goto("/zh-Hans/explore/atlas?q=rules")
  const atlasUrl = new URL(page.url())
  expect(atlasUrl.pathname).toBe("/zh/explore/atlas")
  expect(atlasUrl.searchParams.get("q")).toBe("rules")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(
    page.getByRole("heading", { name: "世界观地图", exact: true }),
  ).toBeVisible()
  await expect(page.locator("[data-archetype-matrix]")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Worldview Map", exact: true }))
    .toHaveCount(0)

  await page.goto("/zh-Hans/archetypes")
  await expect(page).toHaveURL(/\/zh\/archetypes$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(page.getByRole("status")).toBeVisible()
  await expect(page.locator("[data-archetype-mark]")).toHaveCount(0)
})

test("unapproved Chinese result reading routes preserve opaque segments and show the page notice", async ({ page }) => {
  const paths = [
    "/zh/ai/results/ai_A-b.9_payload",
    "/zh/modules/security/results/module_A-b.9_payload?foundation=f_123",
    "/zh/perspectives/exposed-ally/result/run_A-b.9_payload",
  ]

  for (const pathname of paths) {
    await page.goto(pathname)
    expect(page.url()).toContain(pathname)
    await expect(page.getByRole("heading", {
      name: "此页面的简体中文内容尚未通过编辑审校",
    })).toBeVisible()
    await expect(page.getByText("You may continue to the English questionnaire.")).toHaveCount(0)
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  }

  await page.goto("/zh/ai/results/switch_A-b.9?source=share#reading-path")
  await page.getByRole("link", { name: "切换至英文" }).last().click()
  await expect(page).toHaveURL(/\/ai\/results\/switch_A-b\.9\?source=share#reading-path$/)
})

test("Chinese Foundation route uses localized item copy with the shared structure", async ({ page }) => {
  const canonical = getFoundationQuestionsForSet("core")[0]
  const localized = getZhHansFoundationQuestionsForSet("core")[0]

  await page.goto("/zh/quiz")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(page.getByRole("heading", { name: "基础问卷", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: localized.prompt })).toBeVisible()
  await expect(page.getByText(canonical.prompt, { exact: true })).toHaveCount(0)
  await expect(page.getByText("简体中文改编测试版", { exact: true })).toBeVisible()
})

test("legacy Chinese Foundation review preserves unknown exposure provenance", async ({ page }) => {
  const questions = getFoundationQuestionsForSet("core")
  const answers = Object.fromEntries(questions.map((question) => [
    question.id,
    question.kind === "likert" ? 4 : question.options[0].id,
  ]))
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    {
      key: QUIZ_STORAGE_KEY,
      value: JSON.stringify({
        v: 4,
        activeMode: "standard",
        contextAssist: false,
        answers,
      }),
    },
  )

  await page.goto("/zh/quiz/review")
  await expect(page.getByRole("heading", { name: "复核你的基础问卷答案" })).toBeVisible()
  await expect(page.getByText(questions[0].prompt, { exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "生成我的结果 →" }).click()
  await expect(page).toHaveURL(/\/zh\/results\/[A-Za-z0-9_-]+$/)
  await expect(page.locator("[data-zh-foundation-result-story] h1")).toHaveText("各维度均处于中点")

  const payload = decodeURIComponent(new URL(page.url()).pathname.split("/").at(-1) ?? "")
  const resolved = resolveFoundationPayload(payload)
  expect(resolved?.provenance).toEqual({
    instrumentStructuralVersion: 4,
    instrumentVersion: 2,
    scoringVersion: 2,
    localeCopyVersion: 0,
    completionLocale: "zh-Hans",
    resultTier: "core",
    questionSet: "core",
  })
  await expect(
    page.getByText("这份草稿没有可核实的作答语言或文案版本记录", { exact: false }),
  ).toBeVisible()
  await expect(
    page.getByText("结构版本 4 · 评分版本 2 · 中文文案版本 未知", { exact: true }),
  ).toBeVisible()
})

test("one canonical Foundation result payload renders in English and Chinese", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: () => false,
    })
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          const testWindow = window as typeof window & { __foundationShareLink?: string }
          testWindow.__foundationShareLink = value
        },
      },
    })
  })
  const englishPath = `/results/${FOUNDATION_SHARE_V3_TOKEN}`
  const chinesePath = `/zh${englishPath}`

  await page.goto(englishPath)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("heading", {
    level: 1,
    name: "Concert",
  })).toBeVisible()
  await expect(page.locator('link[rel="alternate"][hreflang="zh-Hans"]')).toHaveAttribute(
    "href",
    new RegExp(`${chinesePath}$`),
  )

  await page.goto(chinesePath)
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(page.getByRole("heading", {
    level: 1,
    name: "Concert",
  })).toBeVisible()
  await expect(page.getByText("Concert", { exact: true })).toBeVisible()
  await page.getByText("名称、编码与题组", { exact: true }).click()
  await expect(page.getByText("规范英文名称：Concert", { exact: true })).toBeVisible()
  await expect(page.locator('[data-zh-foundation-story-chapter="nearest"]')).toContainText("社会建构主义")
  await expect(page.locator('[data-contribution-status="legacy-unavailable"]')).toBeVisible()
  await expect(
    page.getByText("结构版本 3 · 评分版本 1 · 中文文案版本 1", { exact: true }),
  ).toBeVisible()
  await expect(page.getByText("You first ask whether", { exact: false })).toHaveCount(0)
  await page.getByRole("button", { name: "复制分享链接" }).click()
  await expect(page.getByRole("button", { name: "链接已复制", exact: true }).first()).toBeVisible()
  const copiedShare = await page.evaluate(() => ({
    link: (window as typeof window & { __foundationShareLink?: string }).__foundationShareLink,
    origin: window.location.origin,
  }))
  expect(copiedShare.link).toBe(`${copiedShare.origin}${chinesePath}`)

  await page.getByRole("link", { name: "切换至英文" }).last().click()
  await expect(page).toHaveURL(new RegExp(`${englishPath}$`))
})

test("Foundation history follows payload provenance rather than the viewing locale", async ({ page }) => {
  const resolved = resolveFoundationPayload(FOUNDATION_SHARE_V3_TOKEN)
  expect(resolved).not.toBeNull()
  if (!resolved) return

  const englishSnapshot = {
    timestamp: 1,
    schemaVersion: 3,
    familyKey: resolved.result.familyKey,
    neighborKey: resolved.result.runnerUpKey,
    strategyModifier: resolved.result.strategyModifier,
    normativeModifier: resolved.result.normativeModifier,
    dimensionScores: resolved.dimensionScores,
    locale: "en",
    localeCopyVersion: 1,
  }
  await page.addInitScript(
    ({ key, snapshot }) => localStorage.setItem(key, JSON.stringify([snapshot])),
    { key: RESULT_HISTORY_STORAGE_KEY, snapshot: englishSnapshot },
  )

  await page.goto(`/results/${FOUNDATION_SHARE_V3_TOKEN}`)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await page.waitForLoadState("networkidle")
  const history = await page.evaluate((key) =>
    JSON.parse(localStorage.getItem(key) ?? "[]"), RESULT_HISTORY_STORAGE_KEY)
  expect(history).toEqual([englishSnapshot])
})

test("one canonical Profile Share V3 payload renders in English and Chinese", async ({ page }) => {
  const englishPath = `/profile/share/${PROFILE_SHARE_V3_TOKEN}`
  const chinesePath = `/zh${englishPath}`

  await page.goto(englishPath)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("heading", { name: "Concert" })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${englishPath}$`))
  await expect(page.locator('link[rel="alternate"][hreflang="zh-Hans"]')).toHaveAttribute(
    "href",
    new RegExp(`${chinesePath}$`),
  )

  await page.goto(`${chinesePath}?source=shared-profile#foundation`)
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
  await expect(page.getByRole("heading", {
    level: 1,
    name: "共享的画像记录",
  })).toBeVisible()
  await expect(page.getByText("Concert", { exact: true })).toBeVisible()
  await expect(page.getByText(/注册专名沿用基础模型的规范英文名称/)).toBeVisible()
  await expect(page.locator("[data-profile-question]")).toHaveCount(5)
  await expect(page.locator("[data-profile-domain-slot]")).toHaveCount(3)
  await expect(page.locator('[data-reviewed-relations="unavailable"]')).toBeVisible()
  await expect(page.getByText("5.80", { exact: true })).toHaveCount(0)
  await page.getByRole("link", { name: "切换至英文" }).last().click()
  await expect(page).toHaveURL(
    new RegExp(`${englishPath}\\?source=shared-profile#foundation$`),
  )
})

test("Chinese Profile derives display labels from canonical saved records", async ({ page }) => {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: PROFILE_STORAGE_KEY, value: JSON.stringify(profileStoreV5) },
  )
  await page.goto("/zh/profile")
  await expect(page.getByRole("heading", {
    level: 1,
    name: "保存在这台设备上的画像记录",
  })).toBeVisible()
  await expect(page.getByRole("heading", { name: "已保存的基础解读" })).toBeVisible()
  await expect(page.getByText(
    "当前解读最接近自由制度主义，并保留社会建构主义作为最近参照。",
    { exact: true },
  )).toBeVisible()
  await expect(page.getByText(
    "最相邻的模型传统：自由制度主义；最近参照：社会建构主义。",
    { exact: true },
  )).toBeVisible()
  await expect(page.locator("article.profile-domain-record")).toHaveCount(3)
  await expect(page.getByRole("heading", {
    name: "经审校的跨领域关系",
  })).toBeVisible()
  await expect(page.getByText(
    "目前没有经过审校、可在此展示的跨领域关系。",
    { exact: true },
  )).toBeVisible()
  await expect(page.getByText("Liberal Institutionalist")).toHaveCount(0)
})

test("approved Chinese long-form routes never silently render unapproved English prose", async ({ page }) => {
  const current = getPublishedCurrentCases()[0] ?? null
  expect(current).not.toBeNull()
  if (current) {
    await page.goto(`/zh/cases/${current.slug}`)
    await expect(page.getByText(current.briefing, { exact: true })).toHaveCount(0)
  }

  const pattern = getAtlasLitePattern("institution-builder")
  expect(pattern).not.toBeNull()
  if (pattern) {
    await page.goto(`/zh/explore/atlas/${pattern.id}`)
    await expect(page.getByText(pattern.detailSummary, { exact: true })).toHaveCount(0)
    await expect(page.getByText(pattern.cardPressureNote, { exact: true })).toHaveCount(0)
  }

  const reference = REFERENCE_PROFILE_CATALOG.profiles.find((profile) => profile.id === "john-mearsheimer")
  expect(reference).toBeDefined()
  if (reference) {
    await page.goto(`/zh/explore/reference/${reference.id}`)
    await expect(page.getByText(reference.summary, { exact: true })).toHaveCount(0)
    await expect(page.getByText(reference.scopeNote, { exact: true })).toHaveCount(0)
    if (reference.scope !== "ai-governance") {
      for (const estimate of Object.values(reference.dimensionEstimates)) {
        if (estimate) await expect(page.getByText(estimate.note, { exact: true })).toHaveCount(0)
      }
    }
  }
})

test("English and Chinese home and /current agree on the available case", async ({ page }) => {
  for (const locale of ["en", "zh-Hans"] as const) {
    const prefix = locale === "zh-Hans" ? "/zh" : ""
    const destination = getCurrentCaseDestination(locale)
    await page.goto(prefix || "/")
    const entry = page.getByRole("link", { name: getCurrentCaseEntry(locale).label, exact: true })
    await expect(entry).toHaveAttribute("href", destination)
    await entry.click()
    await expect(page).toHaveURL(url => url.pathname === destination)
    await page.goto(`${prefix}/current`)
    await expect(page).toHaveURL(url => url.pathname === destination)
  }

  await page.goto("/zh/cases")
  await expect(page.getByRole("heading", { name: "研判当前案例" })).toBeVisible()
  for (const record of getPublishedCurrentCases()) {
    await expect(page.locator(`main li:has(a[href="/zh/cases/${record.slug}"])`)).toContainText("证据更新至")
  }
})

for (const locale of ["en", "zh-Hans"] as const) {
  test(`the Brazil aircraft judgment leads to Foundation in ${locale}`, async ({ page }) => {
    const prefix = locale === "en" ? "" : "/zh"
    const slug = "brazil-aircraft-tariff-decision"
    const path = `${prefix}/cases/${slug}`
    const flow = currentCaseContent(locale).flow
    await page.goto(path)
    await page.getByRole("link", { name: flow.sourceLedger }).click()
    await expect(page).toHaveURL(url => url.pathname === `${path}/sources`)
    await expect(page.locator('a[href*="ds646_e.htm"]').first()).toBeVisible()
    await page.goBack()
    await page.getByRole("button", { name: flow.makeFirstJudgment }).click()
    await page.locator('input[name="initial-option"][value="aircraft-exemption"]').check()
    await page.locator('input[name="initial-confidence"][value="3"]').check()
    await page.getByRole("button", { name: flow.continue, exact: true }).click()
    await page.getByRole("checkbox").first().check()
    await page.getByRole("button", { name: flow.seeReadings }).click()
    await expect(page.getByRole("heading", { name: flow.readingsHeading(3) })).toBeVisible()
    await page.getByRole("button", { name: flow.testAssumption }).click()
    await page.locator('input[name="assumption-challenge"][value="priority"]').check()
    await page.getByRole("button", { name: flow.makeFinalJudgment }).click()
    await page.locator('input[name="final-option"][value="legal-case"]').check()
    await page.locator('input[name="final-confidence"][value="4"]').check()
    await page.getByRole("button", { name: flow.seeMovement }).click()
    await expect(page.getByText(flow.saved, { exact: true })).toBeVisible()
    const next = page.getByRole("region", { name: /Foundation questionnaire|开始基础问卷/ }).getByRole("link")
    await expect(next).toHaveAttribute("href", `${prefix}/quiz`)
    await next.click()
    await expect(page).toHaveURL(url => url.pathname === `${prefix}/quiz`)
    await page.goBack()
    await expect(page.getByRole("heading", { name: flow.movementHeading })).toBeVisible()
  })
}

test("Current Case keeps its locale-neutral draft IDs and step across language switching", async ({ page }) => {
  const current = getPublishedCurrentCases()[0] ?? null
  expect(current).not.toBeNull()
  if (!current) return

  await page.goto(`/zh/cases/${current.slug}`)
  await page.getByRole("button", { name: "作出初步判断" }).click()
  await page.locator('input[name="initial-option"]').first().check()
  await page.locator('input[name="initial-confidence"][value="3"]').check()
  await page.getByRole("button", { name: "继续", exact: true }).click()
  await page.locator('input[type="checkbox"]').first().check()

  await page.getByRole("link", { name: "切换至英文" }).first().click()
  await expect(page).toHaveURL(new RegExp(`/cases/${current.slug}$`))
  await expect(
    page.getByRole("heading", { name: "Which reasons shaped your first judgment?" }),
  ).toBeVisible()
  await expect(page.locator('input[type="checkbox"]').first()).toBeChecked()

  await page.getByRole("link", { name: "Switch to Simplified Chinese" }).first().click()
  await expect(page).toHaveURL(new RegExp(`/zh/cases/${current.slug}$`))
  await expect(page.getByRole("heading", { name: "哪些理由影响了你的初步判断？" })).toBeVisible()
  await expect(page.locator('input[type="checkbox"]').first()).toBeChecked()

  await page.goto("/zh/profile")
  const judgments = page.getByRole("region", { name: "你的案例判断如何变化" })
  await expect(judgments.getByText("草稿 · 判断依据")).toBeVisible()
  await judgments.getByRole("link", { name: "继续作答" }).click()
  await expect(page.getByRole("heading", { name: "哪些理由影响了你的初步判断？" })).toBeVisible()
  await expect(page.locator('input[type="checkbox"]').first()).toBeChecked()
})

test("language switching preserves pathname, query, and hash without a locale cookie", async ({ page, context }) => {
  await page.goto("/about?source=language-test#limits")
  await page.getByRole("link", { name: "Switch to Simplified Chinese" }).click()
  await expect(page).toHaveURL(/\/zh\/about\?source=language-test#limits$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")

  await page.getByRole("link", { name: "切换至英文" }).first().click()
  await expect(page).toHaveURL(/\/about\?source=language-test#limits$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")

  const localeCookies = (await context.cookies()).filter((cookie) =>
    cookie.name.toLowerCase().includes("locale"),
  )
  expect(localeCookies).toEqual([])
})

test("approved route metadata exposes canonical and reciprocal language alternates", async ({ page }) => {
  for (const pathname of ["/about", "/zh/about"] as const) {
    await page.goto(pathname)
    const expectedCanonical = pathname.startsWith("/zh") ? "/zh/about" : "/about"
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${expectedCanonical.replaceAll("/", "\\/")}$`),
    )
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      "href",
      /\/about$/,
    )
    await expect(page.locator('link[rel="alternate"][hreflang="zh-Hans"]')).toHaveAttribute(
      "href",
      /\/zh\/about$/,
    )
  }
})

test("Chinese continuation links stay in locale and preserve review-status handoffs", async ({ page }) => {
  await page.goto("/zh/explore/atlas")
  await expect(page.getByRole("link", { name: "完成基础问卷 →" })).toHaveAttribute(
    "href",
    "/zh/quiz",
  )
  await expect(page.getByRole("link", { name: "尝试另一种战略处境 →" })).toHaveAttribute(
    "href",
    "/zh/perspectives",
  )

  await page.goto("/zh/profile")
  await expect(page.getByRole("link", { name: "开始简体中文基础问卷" })).toHaveAttribute(
    "href",
    "/zh/quiz",
  )
})

test("Chinese Worldview Map never double-prefixes a localized saved result", async ({ page }) => {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: PROFILE_STORAGE_KEY, value: JSON.stringify(profileStoreV5) },
  )
  await page.goto("/zh/explore/atlas?layers=my-profile,atlas-patterns&view=list")

  const savedResultLink = page.locator('a[href*="/results/"]').filter({ hasText: "打开" }).first()
  await expect(savedResultLink).toHaveAttribute("href", /^\/zh\/results\//)
  await expect(savedResultLink).not.toHaveAttribute("href", /\/zh\/zh\//)
})

test("Chinese Current Case and profile routes expose localized Open Graph metadata", async ({ page, request }) => {
  const current = getPublishedCurrentCases()[0] ?? null
  expect(current).not.toBeNull()
  if (!current) return

  await page.goto(`/zh/cases/${current.slug}`)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /[\u3400-\u9fff]/u)
  const imageUrl = await page.locator('meta[property="og:image"]').getAttribute("content")
  expect(imageUrl).toBeTruthy()
  if (imageUrl) {
    const imageResponse = await request.get(new URL(imageUrl).pathname)
    expect(imageResponse.status()).toBe(200)
    expect(imageResponse.headers()["content-type"]).toContain("image/png")
    expect((await imageResponse.body()).byteLength).toBeGreaterThan(10_000)
  }

  await page.goto("/zh/explore/atlas/institution-builder")
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "规则与合作｜决策模式")
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /这种决策模式/u)
})

test("English and Chinese share routes are private and no-store", async ({ request }) => {
  test.skip(!process.env.CI, "Next dev intentionally replaces page cache headers with no-cache.")

  for (const pathname of [
    "/results/cache-test-payload",
    "/zh/results/cache-test-payload",
    "/ai/results/cache-test-payload",
    "/modules/security/results/cache-test-payload",
    "/perspectives/coalition-manager/result/cache-test-payload",
    "/profile/share/cache-test-payload",
    "/zh/profile/share/cache-test-payload",
  ]) {
    const response = await request.get(pathname)
    expect(response.headers()["x-robots-tag"], pathname).toContain("noindex")
    expect(response.headers()["cache-control"], pathname).toBe("private, no-store, max-age=0")
  }
})

test("World Stage sends only its origin to the restricted Mapbox token", async ({ request }) => {
  for (const pathname of ["/world-stage", "/zh/world-stage"]) {
    const response = await request.get(pathname)
    expect(response.headers()["referrer-policy"], pathname).toBe(
      "strict-origin-when-cross-origin",
    )
  }


  for (const pathname of ["/", "/zh"]) {
    const response = await request.get(pathname)
    expect(response.headers()["referrer-policy"], pathname).toBe("no-referrer")
  }

  const privateResponse = await request.get("/results/referrer-policy-test")
  expect(privateResponse.headers()["referrer-policy"]).toBe("no-referrer")
})

test.describe("390px Simplified Chinese shell", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  const current = getPublishedCurrentCaseBySlug("europe-missile-defence-coalition-ukraine")
  const dynamicPaths = current
    ? [`/zh/cases/${current.slug}`, `/zh/cases/${current.slug}/sources`]
    : []

  for (const pathname of [
    "/zh",
    "/zh/world-stage",
    "/zh/method",
    "/zh/quiz",
    "/zh/results/mobile_payload",
    `/zh/results/${FOUNDATION_SHARE_V3_TOKEN}`,
    `/zh/profile/share/${PROFILE_SHARE_V3_TOKEN}`,
    "/zh/profile",
    "/zh/explore/atlas",
    "/zh/explore/atlas/institution-builder",
    "/zh/explore/reference",
    "/zh/explore/reference/john-mearsheimer",
    ...dynamicPaths,
  ] as const) {
    test(`${pathname} stays within the viewport`, async ({ page }) => {
      await page.goto(pathname)
      const dimensions = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth)
      await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans")
    })
  }

  test("approved Chinese editorial and source-ledger snapshots", async ({ page }) => {
    await page.goto("/zh/method")
    await expect(page.getByRole("heading", { name: "这项清单如何工作" })).toBeVisible()
    await settleVisualSnapshot(page)
    await expect.soft(page).toHaveScreenshot("decision-release-zh-method-390.png")

    // Preserve the issued copy-1 visual baseline. Copy 2 has its own Batch B capture and exact-copy checks.
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({v:7,activeMode:"standard",questionSet:"core",orderSeed:"synthetic-copy1-snapshot",answers:{},contextAssist:false,itemLatencyBuckets:{},foundationCopy:{status:"single-copy",locale:"zh-Hans",version:1}})), QUIZ_STORAGE_KEY)
    await page.goto("/zh/quiz")
    await expect(page.getByRole("heading", {
      name: getZhHansFoundationQuestionsForSet("core",undefined,1)[0].prompt,
    })).toBeVisible()
    await settleVisualSnapshot(page)
    await expect.soft(page).toHaveScreenshot("zh-foundation-quiz-390.png")

    await page.goto(`/zh/results/${FOUNDATION_SHARE_V3_TOKEN}`)
    await expect(page.locator("main h1")).toBeVisible()
    await settleVisualSnapshot(page)
    await expect.soft(page).toHaveScreenshot("result-interpretation-zh-foundation-result-390.png")

    if (current) {
      await page.goto(`/zh/cases/${current.slug}/sources`)
      await expect(page.locator("main h1")).toBeVisible()
      await settleVisualSnapshot(page)
      await expect.soft(page).toHaveScreenshot("zh-current-case-sources-390.png")
    }
  })

  test("Chinese Foundation result remains stable under the Windows CJK font stack", async ({ page }) => {
    await page.goto(`/zh/results/${FOUNDATION_SHARE_V3_TOKEN}`)
    await page.addStyleTag({
      content: `
        html:lang(zh-Hans) {
          --font-serif: "Microsoft YaHei", "SimSun", "Noto Serif CJK SC", serif;
          --font-sans: "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
        }
      `,
    })
    await expect(page.locator("main h1")).toBeVisible()
    await settleVisualSnapshot(page)
    await expect(page).toHaveScreenshot("result-interpretation-zh-foundation-result-windows-font-390.png")
  })
})

test("Chinese Current Case print keeps the source ledger and CJK print stack", async ({ page }) => {
  const current = getPublishedCurrentCases()[0] ?? null
  expect(current).not.toBeNull()
  if (!current) return

  await page.goto(`/zh/cases/${current.slug}`)
  await page.emulateMedia({ media: "print" })
  const summary = page.locator('[aria-label="可打印的当前案例摘要"]')
  await expect(summary).toBeVisible()
  await expect(page.getByRole("heading", { name: current.title })).toBeHidden()
  const printState = await summary.evaluate((element) => ({
    fontFamily: getComputedStyle(element).fontFamily,
    metadataFontFamily: getComputedStyle(element.querySelector("dt")!).fontFamily,
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    hasOriginalTitle: element.textContent?.includes("原文标题：") ?? false,
  }))
  expect(printState.fontFamily).toMatch(/Songti|STSong|SimSun|Noto Serif CJK/)
  expect(printState.metadataFontFamily).toMatch(/PingFang|Hiragino|Microsoft YaHei|Noto Sans CJK/)
  expect(printState.metadataFontFamily).not.toMatch(/Arial/)
  expect(printState.documentWidth).toBeLessThanOrEqual(printState.viewportWidth)
  expect(printState.hasOriginalTitle).toBe(true)
})

test("approved Chinese routes have renderable CJK glyphs", async ({ page }) => {
  const current = getPublishedCurrentCases()[0] ?? null
  const paths = [
    "/zh",
    "/zh/method",
    "/zh/quiz",
    `/zh/results/${FOUNDATION_SHARE_V3_TOKEN}`,
    "/zh/explore/atlas",
    "/zh/explore/atlas/institution-builder",
    "/zh/explore/reference/john-mearsheimer",
    ...(current ? [`/zh/cases/${current.slug}/sources`] : []),
  ]

  for (const pathname of paths) {
    await page.goto(pathname)
    const missing = await page.evaluate(() => {
      const visible = Array.from(document.querySelectorAll<HTMLElement>("body *"))
        .filter((element) => {
          const style = getComputedStyle(element)
          const rect = element.getBoundingClientRect()
          return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0
        })
      const samples = new Map<string, { char: string; family: string }>()
      for (const element of visible) {
        const family = getComputedStyle(element).fontFamily
        for (const char of (element.textContent ?? "").match(/[\u3400-\u9fff\uf900-\ufaff]/gu) ?? []) {
          samples.set(`${family}\u0000${char}`, { char, family })
        }
      }

      const canvas = document.createElement("canvas")
      canvas.width = 64
      canvas.height = 64
      const context = canvas.getContext("2d", { willReadFrequently: true })
      if (!context) return ["Canvas 2D unavailable"]
      const fingerprint = (char: string, family: string) => {
        context.clearRect(0, 0, 64, 64)
        context.font = `40px ${family}`
        context.fillStyle = "#000"
        context.textBaseline = "top"
        context.fillText(char, 4, 4)
        const pixels = context.getImageData(0, 0, 64, 64).data
        let hash = 2166136261
        let ink = 0
        for (let index = 3; index < pixels.length; index += 4) {
          const alpha = pixels[index]
          if (alpha) ink += 1
          hash = Math.imul(hash ^ alpha, 16777619)
        }
        return `${ink}:${hash >>> 0}`
      }

      const failures: string[] = []
      for (const { char, family } of samples.values()) {
        const actual = fingerprint(char, family)
        const replacement = fingerprint("�", family)
        const unassigned = fingerprint("\uffff", family)
        if (actual.startsWith("0:") || actual === replacement || actual === unassigned) {
          failures.push(`${char} (${family})`)
        }
      }
      return failures.slice(0, 20)
    })
    expect(missing, pathname).toEqual([])
  }
})
