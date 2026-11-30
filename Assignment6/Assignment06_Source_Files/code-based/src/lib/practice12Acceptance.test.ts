// Assignment 06 — eight common acceptance tests for the duration-based
// availability flow.
// Room A-101, simulated now = 09:00 (540), existing booking 10:00–11:00 (600–660).
import { describe, it, expect } from "vitest";
import {
  evaluateDurationRequest,
  type DurationInput,
} from "@/lib/availability";
import { EXISTING_BOOKINGS, ROOM, SIMULATED_NOW } from "@/lib/demoData";

function request(overrides: Partial<DurationInput> = {}): DurationInput {
  return {
    roomId: ROOM.id,
    start: 720, // 12:00, after the 10:00–11:00 booking
    duration: 60,
    now: SIMULATED_NOW,
    blocked: false,
    bookings: EXISTING_BOOKINGS,
    ...overrides,
  };
}

describe("Assignment 06 acceptance tests", () => {
  it("T1 free interval: 12:00 + 60 min is available", () => {
    const d = evaluateDurationRequest(request());
    expect(d.available).toBe(true);
    expect(d.reason).toBe("available");
    expect(d.message).toContain("12:00");
    expect(d.message).toContain("13:00");
  });

  it("T2 overlap: 10:30 + 60 min overlaps the 10:00–11:00 booking", () => {
    const d = evaluateDurationRequest(request({ start: 630 }));
    expect(d.available).toBe(false);
    expect(d.reason).toBe("overlapping");
    expect(d.message).toContain("overlaps with existing booking 10:00–11:00");
  });

  it("T3 blocked room: 12:00 + 60 min is rejected when blocked", () => {
    const d = evaluateDurationRequest(request({ blocked: true }));
    expect(d.available).toBe(false);
    expect(d.reason).toBe("blocked");
    expect(d.message).toContain("blocked");
  });

  it("T4 zero duration is rejected", () => {
    const d = evaluateDurationRequest(request({ duration: 0 }));
    expect(d.available).toBe(false);
    expect(d.reason).toBe("invalid-time");
    expect(d.message).toContain("strictly before");
  });

  it("T5 121 minutes exceeds the 120-minute maximum", () => {
    const d = evaluateDurationRequest(request({ duration: 121 }));
    expect(d.available).toBe(false);
    expect(d.reason).toBe("too-long");
    expect(d.message).toContain("121 minutes");
  });

  it("T6 past start: 08:00 + 60 min is rejected because start <= now", () => {
    const d = evaluateDurationRequest(request({ start: 480 }));
    expect(d.available).toBe(false);
    expect(d.reason).toBe("past-request");
    expect(d.message).toContain("09:00");
  });

  it("T7 adjacent interval: 11:00 + 120 min is free (touches the booking end at 11:00)", () => {
    const d = evaluateDurationRequest(request({ start: 660, duration: 120 }));
    expect(d.available).toBe(true);
    expect(d.reason).toBe("available");
    expect(d.message).toContain("11:00");
    expect(d.message).toContain("13:00");
  });

  it("T8 repeated checks do not modify the existing bookings", () => {
    const before = structuredClone(EXISTING_BOOKINGS);
    evaluateDurationRequest(request());
    evaluateDurationRequest(request({ start: 630 }));
    evaluateDurationRequest(request({ blocked: true }));
    evaluateDurationRequest(request({ duration: 0 }));
    evaluateDurationRequest(request({ duration: 121 }));
    expect(EXISTING_BOOKINGS).toEqual(before);
    expect(EXISTING_BOOKINGS.length).toBe(1);
  });
});
