# Final Demo Checklist (20 min live + 10 min Q&A)

A run-of-show that hits every rubric item. Rehearse once end-to-end.

## Before the demo

- [ ] `npm install` on a clean clone works; `npm run dev:server` + `npm run dev:client` both start.
- [ ] Deploy is live and reachable; paste the URL into the README placeholders.
- [ ] GitHub Actions shows a green PR run and a green deploy run; grab the URL.
- [ ] Add real screenshots to `docs/` and the README table.
- [ ] Fill in team names/responsibilities in the README.
- [ ] Each member has submitted `sprints/sprint-3-reflection.md` (due 24h after).
- [ ] Tag the final commit: `git tag sprint-3-final && git push origin sprint-3-final`.

## Live demo flow (~20 min)

1. **Home (1–2 min)** — the 4.5–5.0 premise; search a city.
2. **Search + filters + sort (3 min)** — show results are all 4.5★+; drop the
   minimum-review filter to reveal more; switch sort to "Best overall" and
   explain it's _our_ weighted formula (rating vs. review volume), not official.
3. **Map (3 min)** — clustered markers, **map/list/split** toggle; hover a card →
   marker highlights; click a marker → card highlights. Mention the **list is the
   accessible alternative** to the map.
4. **Geolocation (1 min)** — "Find Restaurants Near Me"; if you can, deny the
   prompt to show the graceful fallback message. _(Advanced platform tech.)_
5. **Details (3 min)** — hero + tabs; **Menu** shows the "Sample data (demo)"
   label; **Popular Picks** shows "Frequently mentioned in available reviews" with
   counts (the honesty story); **Location** mini-map + directions.
6. **Accounts (2 min)** — register, save a favorite, add a note, show recent
   searches, then the remove-confirmation **modal** (traps focus, Escape closes).
7. **Accessibility (2 min)** — tab through with the keyboard: skip link, focus
   rings, arrow-key tabs. Mention axe tests. _(Perfect Framework concern.)_
8. **Under the hood (2–3 min)** — GitHub Actions (PR checks + deploy), the
   structured logs in the server terminal with correlation ids, and `/api/metrics`.

## Vernacular to name explicitly (rubric)

- [ ] **≥3 GoF:** Strategy (sorting), Factory (providers/repositories), Observer
      (selection store), Adapter (providers) — see `PATTERNS.md`.
- [ ] **≥2 EIPs:** Message Channel (client↔API), Content-Based Router (search).
- [ ] **Framework concern:** Accessibility (WCAG AA) — with code references.
- [ ] **Advanced tech:** Geolocation API — name the API surface.
- [ ] **CI/CD** named as the framework's "CI/CD" concern.

## Q&A prep

- [ ] Where do API keys live? (Server only; browser talks to `/api`.)
- [ ] How does "Best overall" avoid a 5.0/1-review beating a 4.8/2000-review?
- [ ] What happens with no `DATABASE_URL`? (In-memory repositories.)
- [ ] How is a search traced end-to-end? (Correlation id through logs + errors.)
