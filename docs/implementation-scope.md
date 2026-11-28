# Team Pulse implementation scope

Reference: *Savvy Signature – Team Pulse Implementation Blueprint*, six pages, supplied by the user.

## Intended dashboard

- A full-screen 16:9 virtual office with employee characters.
- Working, on-break, in-meeting and offline presence states.
- A header showing branding, the clock and connection status; weather is proposed in the blueprint but its source is unspecified.
- Four panels covering team availability, task progress, active projects and upcoming deadlines.
- Periodic data refresh, with character movement responding to presence changes.

## Requirements to resolve

| Area | Open requirement |
| --- | --- |
| Data source | Identify the existing task portal, or confirm that standalone team management is additional scope. |
| Presence | Define manual updates, activity signals, inactivity timeouts, overrides and the reporting timezone. |
| Metrics | Define task completion percentages, project progress, overdue rules and the reporting period. |
| TV access | Define device enrolment, revocation and the minimum data visible on a shared screen. The blueprint's URL secret is a proposal requiring review. |
| Visual assets | Supply or produce the empty office image, foreground cutouts and consistent character assets. |
| Animation | Choose Rive or video sprites; define meeting/offline behaviour, facing directions, depth ordering and interrupted transitions. |
| Hardware | Identify the actual playback device, browser, display resolution and kiosk environment. |
| Operations | Define stale-data messaging, retry behaviour, restart recovery and deployment refresh. |

## Boundaries

The blueprint assumes an existing authenticated portal and database. It does not specify a complete standalone task-management application.

Asset sizes, frame rates and continuous playback reliability are targets to validate on the chosen hardware, not established guarantees.

No production migration, live integration or deployment is authorised merely by including it in the blueprint.

## Demo implementation

The React, Vite and Tailwind dashboard uses fictional JSON data. The mock member cards can switch between four presence states. Gurugram weather comes from Open-Meteo. Supabase Realtime, production access and kiosk deployment are separate from the demo.
