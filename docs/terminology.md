# Terminology

This file explains the project-specific shorthand used in the codebase and recommendation logic.

## Recommendation Terms

### answerData

The raw answers submitted from the filter UI. The four core answers — language, primary language, its specification, and organisation — are posted to `/form/coursedata`; the rest are applied by the client.

### CourseData

The shape of one recommendable course realization: the merged realization and unit data, its resolved `customCodeUrns`, period, and `normalizedStudyPlace`. This is what `/form/coursedata` returns an array of, and what every filter check takes.

### tier

The sort rank the server gives a course in `src/server/util/recommender.ts`. Faculty-specific courses rank above generic `KAIKKI` ones, which rank above mentoring courses, which rank above `ERI` / challenge ones; exams are pushed below everything. It decides order only — nothing is dropped for ranking low, and the user's answers are not scored against a profile.

## Filter Terms

### filter

In the frontend and admin UI, a filter is one user-facing question or control that influences recommendation behavior.

### displayType

How a filter is rendered in the UI, for example:

- `singlechoice`
- `multichoice`
- `dropdownselect`
- `info-only`

### neutral

A sentinel value meaning “user did not answer this”. It usually prevents the answer from affecting filtering or scoring too strongly.

## Database Shorthand

### Cu

Short for course unit.

In practice this model stores unit-level data such as course codes. In the recommendation flow, the app first looks up course units by course code.

### Cur

Short for course realization.

This is the actual teaching instance / realization that can be recommended. A course realization has dates, names, custom code URNs, realization type URNs, and related metadata.

### CurCu

The join table between `Cur` and `Cu`.

It maps course realizations to course units. The recommender uses it to:

1. find course units by code
2. find the related realization ids
3. load those realizations as recommendation candidates



## Recommendation-Specific Data Terms

### customCodeUrns

A structured set of custom URNs attached to a course realization. These are one of the main ways the system detects special course properties such as graduation, replacement, integrated studies, flexible study mode, or organisation specificity.

### courseCodes

The code list attached to a course unit. These codes are heavily used for:

- organisation/language candidate selection
- mentoring detection
- challenge detection
- generic-vs-specific bonus ranking

### courseUnitRealisationTypeUrn

The realization type URN string on a course realization. The recommender uses this mostly for study place detection, for example remote, online, blended, or contact teaching.

### groupIds

Organisation ids linked to a course realization. These are resolved to organisation records and used for organisation-based recommendation logic.

### recommendation codes

The database rows that tell the recommender which course codes belong to which organisation-language bucket. Read by `allRecommendationCodeRows()`, edited at `/admin/recommendation-codes`, seeded once from `data/data.ts`. See [data.md](data.md).

### course tag

A short key such as `kks-val` or `kkt-mat` that an admin can add to, or ignore on, a course realization from `/admin/course-tags`. Tags are resolved into `customCodeUrns` before the recommender inspects a course, so they override what Sisu sent. See [data.md](data.md).

### visitorHashHex

The SHA-256 of a user's id, used as the key on every usage statistics row instead of the id itself. Stable per person, so unique-visitor counts work, but not reversible from inside the app. See [stats.md](stats.md).

### visitor profile

A visitor's `organisationCode | phase1Code | phase2Code`, merged from their visit rows. The stats page counts profiles, not visits, so one person appearing five times counts once. See [stats.md](stats.md).

### conversion rate

The share of visitors who opened a course page. Unique clickers divided by unique visitors, over whatever the stats filters leave visible. See [stats.md](stats.md).

### snapshot / version

A draft of the whole filter configuration or of all course tags. You build one from a base plus mutations, diff it against what is published, and activate it to publish. Both are stored as a single payload row rather than as edits to the live tables.

