import { expect, test } from "@playwright/test"
import { syntheticProfile, foundationToken } from "../tests/connected-fixtures"
import { syntheticAnswers } from "../tests/decision-exercises/fixtures"
import { foundationCoreQuestions } from "../lib/quiz-schema"
import { generateResult } from "../lib/scoring"
import { CURRENT_FOUNDATION_COPY_VERSIONS } from "../lib/foundation-copy-versions"
import { buildFoundationSharePayload, encodePayload } from "../lib/share"
import { serializeProfileStore } from "../lib/profile-store"
import { FOUNDATION_FRIEND_COMPARISON_KEY, PROFILE_STORAGE_KEY, QUIZ_STORAGE_KEY } from "../lib/storage-keys"
import { openSyntheticReview } from "./fixtures/product-completion"

const saved = syntheticProfile()
const linked = foundationToken()
const zhToken = encodePayload(buildFoundationSharePayload(generateResult(saved.answers, "analyst", "core"), "zh-Hans", "core"))
const enter = "Compare Foundation results"
const accept = "Take Foundation to compare"
const cancel = "Continue without comparing"

for (const zh of [false, true]) {
  test(`${zh ? "Chinese" : "English"} result distinguishes link and local sources, preserves equal results and withholds incompatible scores`, async ({ page }) => {
    const prefix = zh ? "/zh" : ""
    const action = zh ? "比较基础问卷结果" : enter
    const serialized = serializeProfileStore(saved.profile)
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto("/privacy")
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: PROFILE_STORAGE_KEY, value: serialized })

    for (const [token, expected] of [[linked, "different"], [saved.token, "identical"], [zhToken, "withheld"]] as const) {
      const path = prefix + "/results/" + token
      await page.goto(path)
      const open = page.getByRole("button", { name: action, exact: true })
      const comparison = page.locator("[data-friend-comparison]")
      await expect(open).toBeVisible()
      await expect(comparison).toHaveCount(0)
      await open.click()
      await expect(comparison).toHaveAttribute("data-friend-comparison", expected)
      await expect(comparison.getByRole("heading")).toBeFocused()
      if (expected === "withheld") {
        await expect(comparison.getByRole("table")).toHaveCount(0)
        await expect(comparison.getByRole("link", { name: zh ? "链接里的结果" : "Result from the link" })).toHaveAttribute("href", path)
        await expect(comparison.getByRole("link", { name: zh ? "本浏览器保存的结果" : "Result saved in this browser" })).toHaveAttribute("href", prefix + "/results/" + saved.token)
      } else {
        if (expected === "identical") await expect(comparison).toContainText(zh ? "链接相同" : "matches the one saved")
        if (expected === "different") await expect(comparison.locator(".friend-comparison-gaps")).toContainText(zh ? "链接里的结果" : "Result from the link")
        await comparison.getByText(zh ? "查看七个维度的分数" : "See the seven dimension scores").click()
        await expect(comparison.getByRole("columnheader", { name: zh ? "链接里的结果" : "Result from the link" })).toBeVisible()
        await expect(comparison.getByRole("columnheader", { name: zh ? "本浏览器保存的结果" : "Result saved in this browser" })).toBeVisible()
        await expect(comparison.getByRole("rowheader")).toHaveCount(7)
      }
      const width = await comparison.evaluate(el => ({ right: el.getBoundingClientRect().right, scroll: el.scrollWidth, width: el.clientWidth, viewport: innerWidth }))
      expect(width.scroll).toBeLessThanOrEqual(width.width + 1)
      expect(width.right).toBeLessThanOrEqual(width.viewport)
      expect(new URL(page.url()).pathname).toBe(path)
      await page.getByRole("button", { name: zh ? "关闭比较" : "Close comparison", exact: true }).click()
      await expect(open).toBeFocused()
      expect(await page.evaluate(key => localStorage.getItem(key), PROFILE_STORAGE_KEY)).toBe(serialized)
      expect(await page.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
    }
  })
}

test("a recipient resumes their own draft, reviews it and compares with the sender exactly once", async ({ page, browser, baseURL }) => {
  const generateSender = await openSyntheticReview(page, "foundation")
  await generateSender.click()
  await expect(page).toHaveURL(/\/results\//)
  const senderUrl = page.url()
  const senderToken = new URL(senderUrl).pathname.split("/").pop()!
  const recipient = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })
  try {
    const friend = await recipient.newPage()
    await friend.goto(senderUrl)
    await expect(friend.getByRole("button", { name: enter, exact: true })).toBeVisible()
    expect(await friend.evaluate(key => localStorage.getItem(key), PROFILE_STORAGE_KEY)).toBeNull()
    const answers = syntheticAnswers(419, "core")
    delete answers[foundationCoreQuestions.at(-1)!.id]
    await friend.evaluate(({ key, answers }) => localStorage.setItem(key, JSON.stringify({
      v: 7, activeMode: "analyst", questionSet: "core", orderSeed: "friend-comparison",
      answers, contextAssist: false, itemLatencyBuckets: {}, foundationCopy: { status: "single-copy", locale: "en", version: 2 },
    })), { key: QUIZ_STORAGE_KEY, answers })
    await friend.getByRole("button", { name: enter, exact: true }).click()
    expect(await friend.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
    await friend.getByRole("button", { name: accept }).click()
    await expect(friend).toHaveURL(/\/quiz$/)
    await expect(friend.getByRole("button", { name: cancel })).toBeVisible()
    await expect(friend.locator('[aria-label="Saved questionnaire"]')).toContainText(`${foundationCoreQuestions.length - 1} of ${foundationCoreQuestions.length} answered`)
    await friend.getByRole("button", { name: "Continue where I left off" }).click()
    await friend.locator(".answer-button, .option-card").first().click()
    await friend.getByRole("button", { name: /Review your answers/ }).click()
    await expect(friend).toHaveURL(/\/quiz\/review$/)
    await expect(friend.getByRole("button", { name: cancel })).toBeVisible()
    await friend.getByRole("button", { name: "Generate my result →", exact: true }).click()
    const comparison = friend.locator("[data-friend-comparison]")
    await expect(comparison).toHaveAttribute("data-friend-comparison", "different")
    await expect(comparison.locator(".friend-comparison-gaps")).toContainText("Result you just completed")
    const ownUrl = new URL(friend.url())
    const ownToken = ownUrl.pathname.split("/").pop()!
    expect(ownToken).not.toBe(senderToken)
    expect(ownUrl.hash + ownUrl.search).toBe("")
    expect(await friend.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
    await expect.poll(() => friend.evaluate(key => JSON.parse(localStorage.getItem(key) || "{}").foundation?.payload, PROFILE_STORAGE_KEY)).toBe(ownToken)
    await friend.reload()
    await expect(friend.getByRole("button", { name: enter, exact: true })).toBeVisible()
    await expect(comparison).toHaveCount(0)
  } finally {
    await recipient.close()
  }
})

test("fresh quiz comparison can be cancelled without losing an answer or claiming the linked result", async ({ page }) => {
  await page.goto("/results/" + linked)
  await page.getByRole("button", { name: enter, exact: true }).click()
  await page.getByRole("button", { name: accept }).click()
  await expect(page).toHaveURL(/\/quiz$/)
  await page.getByRole("button", { name: "Start Foundation", exact: true }).click()
  await page.locator(".answer-button, .option-card").first().click()
  await page.getByRole("button", { name: cancel }).click()
  await expect(page.getByRole("button", { name: cancel })).toHaveCount(0)
  expect(await page.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
  expect(await page.evaluate(key => localStorage.getItem(key), PROFILE_STORAGE_KEY)).toBeNull()
  expect(Object.keys(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).answers, QUIZ_STORAGE_KEY))).toHaveLength(1)
  await page.reload()
  await expect(page.getByRole("button", { name: "Continue where I left off" })).toBeVisible()
  await expect(page.getByRole("button", { name: cancel })).toHaveCount(0)
})

test("missing handoff and denied storage show a recovery action and keep the received link intact", async ({ page }) => {
  await page.goto("/results/" + linked + "#foundation-comparison")
  const section = page.locator("#foundation-comparison")
  await expect(section.getByRole("status")).toContainText("couldn’t recover")
  await expect(section.getByRole("link", { name: "Compare two links manually" })).toHaveAttribute("href", "/compare")
  await section.getByRole("button", { name: "Close comparison" }).click()
  for (const denied of ["localStorage", "sessionStorage"]) {
    await page.goto("/results/" + linked)
    await page.evaluate(denied => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (this === (denied === "localStorage" ? window.localStorage : window.sessionStorage)) throw new DOMException("Storage disabled", "QuotaExceededError")
        return write.call(this, key, value)
      }
    }, denied)
    await section.getByRole("button", { name: enter, exact: true }).click()
    await section.getByRole("button", { name: accept }).click()
    await expect(section.getByRole("status")).toContainText("couldn’t keep")
    expect(new URL(page.url()).pathname).toBe("/results/" + linked)
    expect(await page.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
  }
})

test("review still delivers the recipient’s own result if the previously requested comparison becomes unreadable", async ({ page }) => {
  await openSyntheticReview(page, "foundation")
  await page.goto("/results/" + linked)
  await page.getByRole("button", { name: enter, exact: true }).click()
  await page.getByRole("button", { name: accept }).click()
  await page.getByRole("button", { name: "Continue where I left off" }).click()
  await page.getByRole("button", { name: /Review your answers/ }).click()
  await expect(page.getByRole("heading", { name: "Review your Foundation answers" })).toBeVisible()
  await expect(page.getByRole("button", { name: cancel })).toBeVisible()
  await page.evaluate(key => {
    const read = Storage.prototype.getItem
    Storage.prototype.getItem = function (k) {
      if (k === key && this === window.sessionStorage) throw new DOMException("Storage disabled", "SecurityError")
      return read.call(this, k)
    }
  }, FOUNDATION_FRIEND_COMPARISON_KEY)
  await page.getByRole("button", { name: "Generate my result →", exact: true }).click()
  await expect(page.locator("#foundation-comparison").getByRole("status")).toContainText("couldn’t recover")
  await expect(page.locator("[data-friend-comparison]")).toHaveCount(0)
  expect(new URL(page.url()).pathname).not.toBe("/results/" + linked)
  await page.reload()
  expect(await page.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
})

test("an independent Chinese completion can return the exact same shared result without assuming whose answers they were", async ({ page }) => {
  await page.goto("/zh/results/" + zhToken)
  await page.evaluate(({ key, answers, version }) => localStorage.setItem(key, JSON.stringify({
    v: 7, activeMode: "analyst", questionSet: "core", orderSeed: "zh-friend-comparison",
    answers, contextAssist: false, itemLatencyBuckets: {}, foundationCopy: { status: "single-copy", locale: "zh-Hans", version },
  })), { key: QUIZ_STORAGE_KEY, answers: saved.answers, version: CURRENT_FOUNDATION_COPY_VERSIONS["zh-Hans"] })
  await page.getByRole("button", { name: "比较基础问卷结果", exact: true }).click()
  await page.getByRole("button", { name: "作答并比较" }).click()
  await expect(page).toHaveURL(/\/zh\/quiz$/)
  await page.getByRole("button", { name: "从上次停下的地方继续" }).click()
  await page.getByRole("button", { name: "复核答案 →" }).click()
  await expect(page).toHaveURL(/\/zh\/quiz\/review$/)
  await expect(page.getByRole("button", { name: "继续作答，取消比较" })).toBeVisible()
  await page.getByRole("button", { name: "生成我的结果 →" }).click()
  const comparison = page.locator("[data-friend-comparison]")
  await expect(comparison).toHaveAttribute("data-friend-comparison", "identical")
  await expect(comparison).not.toContainText("打开的链接与此浏览器保存的链接相同")
  await comparison.getByText("查看七个维度的分数").click()
  await expect(comparison.getByRole("columnheader", { name: "刚完成的结果" })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe("/zh/results/" + zhToken)
  expect(await page.evaluate(key => sessionStorage.getItem(key), FOUNDATION_FRIEND_COMPARISON_KEY)).toBeNull()
})
