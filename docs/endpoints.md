# API Endpoints

All routes are prefixed with `/api`. Routes marked **admin** require the `isAdmin` role; **superuser** requires `isSuperuser`.

## Public / Auth

| Method | Path | Purpose |
|---|---|---|
| GET | `/login` | Redirect to OIDC provider |
| GET | `/login/callback` | OIDC callback; redirects to `/` on success |
| GET | `/login/failure` | The login failure stored on the session, or `null` |
| GET | `/logout` | Destroy session and redirect to `/` |
| GET | `/fail` | Returns login failure message |
| GET | `/ping` | Health check |
| GET | `/csrf-token` | Issue a CSRF token; skipped entirely in development and e2e |

## User

| Method | Path | Purpose |
|---|---|---|
| GET | `/user` | Current user info with admin/superuser flags |
| GET | `/user/settings` | User settings (creates defaults if missing) |
| POST | `/user/settings` | Update user settings |
| GET | `/user/studydata` | User's organisations from Sisu |

## Courses & Filters

| Method | Path | Purpose |
|---|---|---|
| POST | `/form/coursedata` | Fetch sorted course recommendations for given answers |
| GET | `/filter-config` | Ordered enabled filter configs for the client UI |
| GET | `/organisations` | All organisations in the database |
| GET | `/organisations/supported` | Organisations that have supported course codes |
| GET | `/organisations/integrated` | Organisation codes that have integrated-studies courses |
| GET | `/backend-locales` | Admin-editable texts resolved for the given org and language picks (see [backend-locales.md](backend-locales.md)) |
| GET | `/version` | App version info (git SHA, package version, release) |

## Feedback & usage tracking

| Method | Path | Purpose |
|---|---|---|
| POST | `/feedback` | Submit user feedback with star rating and metadata |
| POST | `/stats/course-click` | Record that the user opened a course page |
| POST | `/stats/filter-usage` | Record which filters and options the user selected |

## Updater

| Method | Path | Purpose |
|---|---|---|
| POST | `/updater/run` | Trigger a manual updater run (only mounted when `UPDATER_CRON_ENABLED`) |

## Admin

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/user-feedback` | List user feedback entries filtered by date range |
| DELETE | `/admin/user-feedback` | Delete feedback entries by id (`{ ids: number[] }`) |
| DELETE | `/admin/user-feedback/older-than` | Delete all feedback older than a date (`{ before }`) |
| GET | `/admin/courses` | Search course realizations with pagination |
| GET | `/admin/courses/urns` | Unique `customCodeUrns` and realization type URNs across all realizations |
| POST | `/admin/course/review` | Create or update an admin review entry for a course |
| POST | `/admin/updater/run` | Trigger the updater service; `runtype: 'full'` additionally requires superuser, `'courses'` does not |
| GET | `/admin/updater/runs` | List updater run history |
| GET | `/admin/stats` | Unique visitors and their profiles grouped by hour/day/month/year (see [stats.md](stats.md)) |
| GET | `/admin/stats/filters` | Unique users per filter and per option over the same groupings |

### Filter config

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/filter-config` | All filter configs |
| PUT | `/admin/filter-config/:id` | Update a filter config |
| PATCH | `/admin/filter-config/reorder` | Update display order of filter configs |
| POST | `/admin/filter-config/:id/restore` | Restore a filter config to its seed defaults |
| GET | `/admin/filter-config/export` | Download all filter configs as JSON |
| POST | `/admin/filter-config/import` | Import filter configs from JSON |

### Filter config versions

Draft versions of the whole filter configuration. A version is built from a base (the published
config or another version) plus mutations; activating one publishes it.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/filter-config/snapshots` | List versions |
| POST | `/admin/filter-config/snapshots` | Create a version from a base plus mutations |
| GET | `/admin/filter-config/snapshots/:id` | One version's full payload |
| GET | `/admin/filter-config/snapshots/:id/config` | That version's enabled filters in display order, as the client would see them |
| GET | `/admin/filter-config/snapshots/:id/diff` | What this version changes relative to the published config |
| GET | `/admin/filter-config/snapshots/:id/publish-diff` | What activating it would change, in the other direction |
| PATCH | `/admin/filter-config/snapshots/:id` | Rename a version or edit its description |
| POST | `/admin/filter-config/snapshots/:id/mutate` | Apply `{ batches: FilterMutations[] }` in order in one transaction; restricted changes in any batch require superuser and otherwise return `403` with the list |
| POST | `/admin/filter-config/snapshots/:id/activate` | Publish the version |
| GET | `/admin/filter-config/snapshots/:id/editors` | Read-only: `{ otherEditors }` for the version, without counting the caller as an editor (used by the version picker) |
| PUT | `/admin/filter-config/snapshots/:id/editors` | Edit-mode heartbeat; returns `{ otherEditors }`, how many other admins sent one for this version in the last 5 minutes |
| DELETE | `/admin/filter-config/snapshots/:id/editors` | Stop counting as an editor of the version (sent when leaving edit mode) |

### Course tags

Admin-managed tags that override the `customCodeUrns` the recommender sees (see [data.md](data.md)).
Tags are versioned the same way filter configs are.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/course-tags` | All tags |
| POST | `/admin/course-tags/cur-state` | Current tag state for the given realization ids, against a base version |
| GET | `/admin/course-tags/courses` | Paginated course realization search with tags resolved from a base version |
| GET | `/admin/course-tags/course-units` | The same search grouped by course unit |
| POST | `/admin/course-tags/bulk/preview` | How many realizations a bulk tag change would match, and their ids |
| GET | `/admin/course-tags/snapshots` | List tag versions |
| POST | `/admin/course-tags/snapshots` | Create a version from a base plus mutations |
| GET | `/admin/course-tags/snapshots/:id` | One version's payload |
| GET | `/admin/course-tags/snapshots/:id/diff` | What this version changes relative to the published tags |
| GET | `/admin/course-tags/snapshots/:id/publish-diff` | What activating it would change, in the other direction |
| PATCH | `/admin/course-tags/snapshots/:id` | Rename a version or edit its description |
| POST | `/admin/course-tags/snapshots/:id/mutate` | Apply mutations to a version |
| POST | `/admin/course-tags/snapshots/:id/activate` | Publish the version |

### Recommendation codes

The organisation-language course code lists the recommender reads (see [data.md](data.md)).

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/recommendation-codes` | All code rows |
| POST | `/admin/recommendation-codes` | Add a code row; `409` if the code already exists for that organisation and language |
| PUT | `/admin/recommendation-codes/:id` | Update a code row |
| DELETE | `/admin/recommendation-codes/:id` | Delete a code row |

### Recommendation languages

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/recommendation-languages` | All language buckets with the number of codes in each |

### Backend locales

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/backend-locales` | All backend locale keys with their texts |
| POST | `/admin/backend-locales` | Create a backend locale key |
| PUT | `/admin/backend-locales/:key` | Update a key's description |
| POST | `/admin/backend-locales/:key/values` | Add a text to a key |
| PUT | `/admin/backend-locales/values/:id` | Update a text |
| DELETE | `/admin/backend-locales/values/:id` | Delete a text |

## Superuser

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/users` | Search users by name (min 5 chars) |
| POST | `/admin/debug/cause-error` | Throw on purpose, to check error handling and Sentry |
| POST | `/admin/filter-config` | Create a new filter config |
| POST | `/admin/filter-config/snapshots/:id/overwrite` | Replace a filter version's payload |
| DELETE | `/admin/filter-config/snapshots/:id` | Delete a filter version |
| GET | `/admin/course-tags/export` | Download a tag version as JSON |
| POST | `/admin/course-tags/import` | Import tags from JSON into a new version |
| POST | `/admin/course-tags/snapshots/:id/overwrite` | Replace a tag version's payload |
| DELETE | `/admin/course-tags/snapshots/:id` | Delete a tag version |
| GET | `/admin/recommendation-codes/export` | Download all code rows as JSON |
| POST | `/admin/recommendation-codes/import` | Import code rows from JSON |
| POST | `/admin/recommendation-languages` | Create a language bucket; `409` on a duplicate combination |
| PUT | `/admin/recommendation-languages/:id` | Update a language bucket |
| DELETE | `/admin/recommendation-languages/:id` | Delete a language bucket |
| DELETE | `/admin/backend-locales/:key` | Delete a backend locale key and all its texts |
| GET | `/admin/backend-locales/export` | Download all backend locale keys and texts as JSON |
| POST | `/admin/backend-locales/import` | Upsert backend locale keys and texts from JSON |

## Debug (development only)

| Method | Path | Purpose |
|---|---|---|
| GET | `/debug/reset/settings` | Reset current user's settings to defaults |
| GET | `/debug/visits` | Visit counts per visitor with first and last seen |
| GET | `/debug/cur` | Search course realizations by name or code URN |
| GET | `/debug/cur/debug` | All realizations grouped by org URN with unique type URNs |
| GET | `/debug/cu` | Search course units by name or course code |
| GET | `/debug/strict` | Course realizations grouped by `kkt-` URNs |
| GET | `/debug/curcu` | All course realization–unit join rows |
