# Usage Statistics

What the app records about how it is used, and what `/admin/stats` makes of it. The server side is
`src/server/routes/statsRouter.ts` and `src/server/util/userVisitHelpers.ts`; the admin page is
`src/client/components/admin/StatsPage.tsx` with its parts under `stats/`.

## What is recorded

Three tables, all keyed by `visitorHashHex` rather than by user:

| Table | Written when | Columns beyond the hash and date |
|---|---|---|
| `user_visits` | The client calls `GET /user`, at most once per visitor per hour | `organisationCode`, `phase1ProgrammeCode`, `phase1ProgrammeName`, `phase2ProgrammeCode`, `phase2ProgrammeName` |
| `course_page_clicks` | The user opens a recommended course's page | `courseId` |
| `filter_usages` | The user answers a filter, one row per selected option | `filterId`, `optionId` |

`visitorHashHex` is the SHA-256 of the user's id, computed by `hashUser()`. The id itself is never
stored on these rows, so the tables cannot be joined back to a person from inside the app — but the
hash is stable, so the same visitor is recognisable across days, which is what makes unique-visitor
and conversion counts possible.

**Admins and superusers are never recorded.** All three writers return early for them
(`saveUserVisitIfUnique`, `saveCoursePageClick`, `saveFilterUsage`), so clicking around the admin UI
does not move the numbers.

Both click and filter-usage writes call `saveUserVisitIfUnique` first, so a visit row always exists
for anyone who appears in the other two tables.

The study data on a visit row is resolved once, at write time, from the user's study rights
(`getUserVisitStudyData`): the organisation of their first study right with one, and the programme
codes of education phases 1 and 2. A visitor who later changes programme keeps whatever was true
when each row was written.

### Filter usage is deduplicated in the client

`useFilterUsageReporting` (`src/client/contexts/filter/useFilterUsageReporting.ts`) keeps a ref of
the `filterId|optionId` pairs it has already sent and posts only the new ones. So a row means "this
visitor selected this option at least once in this session", not "clicked it n times". Toggling the
same option off and on again does not produce a second row.

## What the admin page shows

Both endpoints take `start`, `end` and `groupBy` (`hour`, `day`, `month`, `year`) and return one
group per label in the range, including empty ones.

### `GET /admin/stats`

Unique visitors per group, plus the visitor profiles behind them.

A **visitor profile** is the triple `organisationCode | phase1Code | phase2Code`
(`src/server/util/visitorProfiles.ts`). A visitor with several visit rows is merged into one profile,
first non-null value per field winning, so one person counts once per group however often they came
back. `visitorGroups()` then collapses identical profiles into counts, which is what the
organisation bar chart and the programme pies are drawn from.

`clickers` is the same structure built from the visitors who appear in `course_page_clicks`. A
clicker with no visit row in range falls back to an all-null profile rather than being dropped.

### Conversion rate

`conversionOf()` in `stats/statsChartData.ts`: clickers divided by visitors, as a percentage, over
whatever the organisation and programme filters currently leave visible. It answers "of the people
who got recommendations, how many opened a course page". Both sides of the fraction are unique
visitors, and both respect the same visibility filters, so the number stays meaningful when you
narrow to one faculty.

### `GET /admin/stats/filters`

Filter usage, counted in unique users rather than events:

- `total.filters[]` — per filter, how many distinct visitors used it, and the same per option
- `groups[].filters[]` — the same per-filter counts within one time group
- `groups[].visitors` — unique visitors in that group, so a usage count can be read as a share

`FilterUsagePanel` and the two heatmaps (`FilterOptionHeatmap`, `FilterPeriodHeatmap`) render this.

## Privacy

The hashing, the admin exclusion and the hourly deduplication are deliberate: they are what keeps
this aggregate rather than a per-user activity log. If you add a column to any of these tables, or a
new table beside them, check it does not reintroduce something that identifies a person, and check
whether `tietosuojaseloste.md` needs to say so.
