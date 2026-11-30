// F1 verification — stale explanation race condition (FIXED).
// Originally reproduced a race where a pending Explain setTimeout could
// overwrite a newer availability result. The production code now tracks and
// cancels the pending timer in handleCheck / handleReset / on input change.
// This test mirrors that fixed state machine and asserts the stale callback
// can no longer fire.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  checkAvailability,
  classifyReason,
  formatTime,
} from "@/lib/availability";
import { explainAvailability } from "@/lib/explainAvailability";
import { ROOM, SIMULATED_NOW, EXISTING_BOOKINGS } from "@/lib/demoData";

interface AppState {
  result: { available: boolean; message: string } | null;
  explanation: { explanation: string; degraded: boolean } | null;
  explaining: boolean;
  lastCheckInput: { start: number; end: number } | null;
  blocked: boolean;
  pendingTimer: ReturnType<typeof setTimeout> | null;
}

function makeState(): AppState {
  return {
    result: null,
    explanation: null,
    explaining: false,
    lastCheckInput: null,
    blocked: false,
    pendingTimer: null,
  };
}

// Mirror of the fixed handleCheck: cancels any pending Explain timer.
function handleCheck(state: AppState, start: number, end: number) {
  cancelPendingExplain(state);
  const res = checkAvailability({
    roomId: ROOM.id,
    start,
    end,
    now: SIMULATED_NOW,
    blocked: state.blocked,
    bookings: EXISTING_BOOKINGS,
  });
  state.result = res;
  state.lastCheckInput = { start, end };
  state.explanation = null;
}

// Mirror of the fixed handleExplain: cancels prior timer before scheduling.
function handleExplain(state: AppState) {
  if (!state.result || !state.lastCheckInput) return;
  cancelPendingExplain(state);
  const last = state.lastCheckInput;
  const snapshotResult = state.result;
  state.explaining = true;
  state.pendingTimer = setTimeout(() => {
    state.pendingTimer = null;
    const reasonCode = classifyReason({
      roomId: ROOM.id,
      start: last.start,
      end: last.end,
      now: SIMULATED_NOW,
      blocked: state.blocked,
      bookings: EXISTING_BOOKINGS,
    });
    const out = explainAvailability({
      roomLabel: ROOM.id,
      startLabel: formatTime(last.start),
      endLabel: formatTime(last.end),
      isAvailable: snapshotResult.available,
      reasonCode,
    });
    state.explanation = out;
    state.explaining = false;
  }, 300);
}

function cancelPendingExplain(state: AppState) {
  if (state.pendingTimer !== null) {
    clearTimeout(state.pendingTimer);
    state.pendingTimer = null;
  }
  state.explaining = false;
}

describe("F1 verification — stale explanation race is prevented", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("a pending Explain timer is cancelled by a later Check, so no stale explanation appears", () => {
    const state = makeState();

    handleCheck(state, 660, 720);
    expect(state.result?.available).toBe(true);

    handleExplain(state);
    expect(state.explaining).toBe(true);
    expect(state.explanation).toBeNull();

    // Second check before the timer fires — cancels the pending timer.
    handleCheck(state, 630, 690);
    expect(state.result?.available).toBe(false);
    expect(state.explanation).toBeNull();
    expect(state.pendingTimer).toBeNull();

    // Advance past 300ms: the cancelled timer does NOT fire.
    vi.advanceTimersByTime(300);
    expect(state.explanation).toBeNull();
    expect(state.explaining).toBe(false);
  });

  it("reset cancels a pending Explain timer", () => {
    const state = makeState();
    handleCheck(state, 660, 720);
    handleExplain(state);
    expect(state.pendingTimer).not.toBeNull();

    cancelPendingExplain(state);
    state.result = null;
    state.explanation = null;
    state.lastCheckInput = null;

    vi.advanceTimersByTime(300);
    expect(state.explanation).toBeNull();
    expect(state.result).toBeNull();
  });

  it("a second Explain cancels the first Explain's timer before scheduling its own", () => {
    const state = makeState();
    handleCheck(state, 660, 720);
    handleExplain(state);
    const firstTimer = state.pendingTimer;

    handleExplain(state);
    expect(state.pendingTimer).not.toBe(firstTimer);

    vi.advanceTimersByTime(300);
    expect(state.explanation).not.toBeNull();
    expect(state.explanation?.explanation).toContain("is free from 11:00 to 12:00");
  });
});
