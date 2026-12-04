# Recommendation Data Model

This file documents the codes, URNs, and heuristics the recommender uses to detect course properties.

## Overview

The recommendation engine depends on three main data sources:

1. `courseCodes` on course units
2. `customCodeUrns` on course realizations
3. `courseUnitRealisationTypeUrn` on course realizations

It also uses:

- organisation links via `groupIds`
- the recommendation code rows in the database
- a few name-based heuristics

Note that `customCodeUrns` is not read straight from the database row. Course tags are applied over
it first — see [Course tags](#course-tags).

## Custom Code URNs

These URNs are inspected from `customCodeUrns`.

### General feature URNs

- `kks-val`
  - Graduation-related course.
- `kks-int`
  - Integrated studies.
- `kks-kor`
  - Replacement course.
  - Also used as part of Finnish challenge-course detection.
- `kks-pre`
  - Mentoring course.
- `kks-muk`
  - Challenge course (`Mukautettu`).
- `kks-jou`
  - Flexible study mode.
- `opintotarjonta:mooc`
  - MOOC course.

### Organisation-specific URNs

These URNs are used to detect whether a course is specific to the user's organisation. The app maps organisation codes to these URNs in `organisationCodeToUrn`.

| Organisation code | Faculty | URN |
|---|---|---|
| `H40` | Humanistinen | `kkt-hum` |
| `H50` | Matemaattis-luonnontieteellinen | `kkt-mat` |
| `H20` | Oikeustieteellinen | `kkt-oik` |
| `H10` | Teologinen | `kkt-teo` |
| `H74` | Svenska social- och kommunalhögskolan | `kkt-ssk` |
| `H70` | Valtiotieteellinen | `kkt-val` |
| `H90` | Eläinlääketieteellinen | `kkt-ela` |
| `H60` | Kasvatustieteellinen | `kkt-kas` |
| `H57` | Bio- ja ympäristö | `kkt-bio` |
| `H80` | Maatalous-metsä | `kkt-mm` |
| `4141` | Soveltava psykologia | `kkt-sps` |
| `H305` | Hammaslääketiede | `kkt-ham` |
| `H30` | Lääketiede | `kkt-laa` |
| `H3456` | Logopedia | `kkt-log` |
| `414` | Psykologia | `kkt-psy` |
| `H55` | Farmasia | `kkt-far` |

## Course tags

The URNs above are what Sisu sends. They are not the last word: admins can add a URN to a
realization that lacks it, or ignore one it has, from `/admin/course-tags`, without waiting for the
data to be fixed upstream.

A *tag key* is one of the short names in this file — `kks-val`, `kkt-mat`, `kks-jou` and so on. A
tag row on a realization has a mode: `add` grants the key, `ignore` strips it. Keys can also be
inherited from the course unit, so tagging a unit covers all of its realizations.

`src/server/util/recommender.ts` resolves this before any detection runs: `resolveCurTags()` merges
the keys already in `customCodeUrns`, the inherited keys and the added ones, drops every ignored
key, and `tagsToCustomCodeUrns()` writes the result back into the realization's `customCodeUrns`.
Both are in `src/common/courseTags.ts`. Everything downstream — the filters, organisation
specificity, challenge detection — reads the tagged value and cannot tell the difference.

Tags are versioned like filter configs: you work on a draft version and activate it to publish.
The routes are in [endpoints.md](endpoints.md).

## Realisation Type URNs

Study place detection does not use `customCodeUrns`. It checks whether `courseUnitRealisationTypeUrn` contains one of the expected study-place identifiers.

### Canonical study-place ids

- `teaching-participation-remote`
- `teaching-participation-online`
- `teaching-participation-blended`
- `teaching-participation-contact`

### Frontend aliases resolved to canonical ids

- `online`
  - `teaching-participation-remote`
  - `teaching-participation-online`
  - `teaching-participation-distance`
- `contact`
  - `teaching-participation-contact`
- `blended`
  - `teaching-participation-blended`

### Special study-place cases

- `exam`
  - Not a realization type URN.
  - Exams are detected heuristically from the Finnish course name containing `tentti`.
- `independent`
  - Detected when `courseUnitRealisationTypeUrn` contains `independent` (e.g. `independent-work-essay`, `independent-work-project`).

## Hardcoded Course Code Sets

These are explicit course-code lists used directly in code.

### Mentoring course codes

These codes set the `mentoring` coordinate to `1`:

- `KK-ENG301`
- `KK-ENG302`
- `KK-ENG303`
- `KK-RUO204`
- `KK-RUO205`
- `KK-RUO206`
- `KK-FIN01`
- `KK-FIN02`
- `KK-FIN08`

### FinMu mentoring course codes

These set the `finmu` coordinate to `1`:

- `KK-FINMU`

### Challenge course-code rules

Challenge detection depends on the user's effective language bucket.

#### `en-secondary`

- course codes: `KK-ENERI`
- custom URNs: none

#### `sv-secondary`

- course codes: `KK-RUERI`
- custom URNs: none

#### `fi-secondary`

- course codes: none
- custom URNs: `kks-kor`

#### `fi-primary`

- course codes: `KK-AIAKVUERI`
- custom URNs: `kks-kor`


## Database-Backed Course Codes

Most organisation-language course codes are not hardcoded in TypeScript. They are rows in the database, read by `allRecommendationCodeRows()` (`src/server/util/dbActions/recommendationCodes.ts`) and edited at `/admin/recommendation-codes`. There was once a spreadsheet, `data/data.xlsx`; it is gone. `data/data.ts` is what it was converted into and is only used to seed the rows once, in `src/server/db/recommendationCodeSeeds.ts`.

The rows answer questions like:

- which course codes belong to a specific organisation?
- which course codes belong to Finnish primary-language writing studies?
- which course codes belong to Swedish secondary-language studies?

### Row shape and selection rules

Each row pairs one `courseCode` with the bucket it belongs to:

| Column | Values | Meaning |
|---|---|---|
| `organisationCode` | `H50`, `H55`, … | The faculty the code is listed for |
| `lang` | `fi`, `sv`, `en` | The language being studied |
| `languageType` | `primary`, `secondary`, `NULL` | Whether this is the student's own school language; `NULL` matches either |
| `primaryLanguageSpecification` | `spoken`, `written`, `NULL` | Which skill the code covers; `NULL` matches either |

`codesForAnswers()` in `src/server/util/organisationCourseRecommmendations.ts` filters on all four. `languageType` is derived by comparing `lang` to the student's school language, and a `writtenAndSpoken` answer matches both `spoken` and `written` rows.

The language buckets themselves are their own table, editable at `/admin/recommendation-languages`: a bucket carries a localized name (`Äidinkieli, suomi: puheviestintä`, `Toinen kotimainen, ruotsi`, `Englanti`, …) plus the `lang`, `languageType` and `primaryLanguageSpecification` that define it. The names are labels for admins; nothing matches on their text.

## Course-Code Patterns Used For Ranking

The scorer also uses broad course-code patterns, not only exact lists.

### `KAIKKI`

If any course code contains `KAIKKI`, the course is treated as generic and receives the generic bonus tier.

### `ERI`

If any course code contains `ERI`, the course is treated as challenge-style in the bonus ranking logic and does not receive the normal bonus-tier uplift.

## Name-Based Heuristics

Some properties are inferred from names rather than structured metadata.

### Exam detection

The app treats a course as an exam when the Finnish name contains:

- `tentti`

### Collaboration detection

The app treats a course as collaboration when:

- the course name contains `tyovaen akatemia` or `laajasalon opisto`, or
- one of the linked organisations contains `Vaasa`

