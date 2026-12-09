import assert from "node:assert/strict"
import test from "node:test"
import { foundationToken } from "@/tests/connected-fixtures"
import { FOUNDATION_FRIEND_COMPARISON_KEY } from "@/lib/storage-keys"
import { clearLocalWorldviewHistory } from "@/lib/local-data"
import {
  bindFoundationComparison, cancelFoundationComparison, FOUNDATION_COMPARISON_ANCHOR,
  pendingFoundationComparison, startFoundationComparison, takeFoundationComparison,
} from "@/lib/foundation-friend-comparison"

function withTab(run: (storage: ReturnType<typeof tabStorage>) => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window")
  const storage = tabStorage()
  Object.defineProperty(globalThis, "window", { configurable: true, value: { sessionStorage: storage } })
  try { run(storage) } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous)
    else Reflect.deleteProperty(globalThis, "window")
  }
}

function tabStorage() {
  const entries = new Map<string, string>()
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value) },
    removeItem: (key: string) => { entries.delete(key) },
  }
}

const linked = foundationToken()
const completed = foundationToken([2, 5, 2, 4, 6, 3, 4])

test("comparison links stay tab-local, bind to an actual completion and are consumed once", () => withTab(storage => {
  assert.equal(bindFoundationComparison(completed), "")
  assert.equal(startFoundationComparison(linked), true)
  assert.deepEqual(pendingFoundationComparison(), { linked })
  assert.equal(takeFoundationComparison(linked), null)
  assert.equal(bindFoundationComparison(completed), `#${FOUNDATION_COMPARISON_ANCHOR}`)
  assert.equal(takeFoundationComparison(linked), null)
  assert.equal(bindFoundationComparison(linked), "")
  assert.equal(takeFoundationComparison(completed), linked)
  assert.equal(takeFoundationComparison(completed), null)
  assert.equal(storage.getItem(FOUNDATION_FRIEND_COMPARISON_KEY), null)
}))

test("equal result tokens can compare after submission; cancellation and delete clear an invitation", () => withTab(storage => {
  startFoundationComparison(linked)
  bindFoundationComparison(linked)
  assert.equal(takeFoundationComparison(linked), linked)
  startFoundationComparison(linked)
  assert.equal(cancelFoundationComparison(), true)
  assert.equal(bindFoundationComparison(completed), "")
  startFoundationComparison(linked)
  clearLocalWorldviewHistory(tabStorage(), storage)
  assert.equal(pendingFoundationComparison(), null)
}))

test("invalid records and denied storage cannot authorize a comparison", () => withTab(storage => {
  assert.equal(startFoundationComparison("not-a-result"), false)
  for (const raw of ["{", '["linked"]', JSON.stringify({ linked, completed: "invalid" })]) {
    storage.setItem(FOUNDATION_FRIEND_COMPARISON_KEY, raw)
    assert.equal(pendingFoundationComparison(), null)
  }
  startFoundationComparison(linked)
  storage.setItem = () => { throw new Error("blocked") }
  assert.equal(bindFoundationComparison(completed), `#${FOUNDATION_COMPARISON_ANCHOR}`)
  assert.equal(pendingFoundationComparison(), null)
  assert.equal(startFoundationComparison(linked), false)
  storage.getItem = () => { throw new Error("blocked") }
  assert.equal(bindFoundationComparison(completed, true), `#${FOUNDATION_COMPARISON_ANCHOR}`)
  assert.equal(bindFoundationComparison(completed), "")
}))
