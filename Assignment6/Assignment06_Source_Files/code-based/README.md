# Smart Campus Room Availability Checker

A Vite + React + TypeScript app that checks whether classroom **A-101** is
available for a requested time interval. No bookings are created, saved, or
confirmed — the app only reports a decision.

## Fictional setup

- **Room:** A-101 (Lecture Hall, 30 students)
- **Simulated current time:** 09:00
- **Existing booking:** 10:00–11:00
- **Booking rules:** start must be in the future, duration 1–120 minutes,
  no overlap with existing bookings, blocked rooms are always unavailable.

## Build & run

```bash
npm install      # install dependencies (first run only)
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Quality checks

```bash
npm run test       # run the Vitest suite
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
```

## Project layout

- `src/lib/availability.ts` — validation + business logic (pure functions)
- `src/lib/explainAvailability.ts` — mock AI explanation adapter
- `src/lib/demoData.ts` — fictional room, time, and booking fixtures
- `src/App.tsx` — UI orchestration only (no business rules)
- `src/lib/*.test.ts` — acceptance and regression tests
