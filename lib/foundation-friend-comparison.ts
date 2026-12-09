import { decodePayload } from "@/lib/share"
import { FOUNDATION_FRIEND_COMPARISON_KEY } from "@/lib/storage-keys"

export const FOUNDATION_COMPARISON_ANCHOR = "foundation-comparison"

type Invitation = { linked: string; completed?: string }

/** An explicitly requested comparison stays in the current tab while the reader answers. */
export function pendingFoundationComparison(): Invitation | null {
  try {
    const raw = window.sessionStorage.getItem(FOUNDATION_FRIEND_COMPARISON_KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== "object" || !("linked" in value)
        || typeof value.linked !== "string" || !decodePayload(value.linked)) return null
    if ("completed" in value) {
      if (typeof value.completed !== "string" || !decodePayload(value.completed)) return null
      return { linked: value.linked, completed: value.completed }
    }
    return { linked: value.linked }
  } catch {
    return null
  }
}

function writeInvitation(invitation: Invitation): boolean {
  try {
    window.sessionStorage.setItem(FOUNDATION_FRIEND_COMPARISON_KEY, JSON.stringify(invitation))
    return true
  } catch {
    return false
  }
}

export function startFoundationComparison(linked: string): boolean {
  return Boolean(decodePayload(linked)) && writeInvitation({ linked })
}

export function cancelFoundationComparison(): boolean {
  try {
    window.sessionStorage.removeItem(FOUNDATION_FRIEND_COMPARISON_KEY)
    return true
  } catch {
    return false
  }
}

/** Called only by the review screen once it has generated a real result. */
export function bindFoundationComparison(completed: string, reviewShowedInvitation = false): string {
  const invite = pendingFoundationComparison()
  if (!invite) {
    // Storage may have become unavailable after the review screen displayed the invitation.
    if (!reviewShowedInvitation) return ""
    cancelFoundationComparison()
    return `#${FOUNDATION_COMPARISON_ANCHOR}`
  }
  if (invite.completed) return ""
  // If the storage write fails, the anchor still brings the reader to the recovery message.
  if (!writeInvitation({ linked: invite.linked, completed })) cancelFoundationComparison()
  return `#${FOUNDATION_COMPARISON_ANCHOR}`
}

export function takeFoundationComparison(completed: string): string | null {
  const invite = pendingFoundationComparison()
  if (!invite || invite.completed !== completed || !cancelFoundationComparison()) return null
  return invite.linked
}
