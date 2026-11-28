# Team Pulse implementation notes

## Phase 0: portal source inspection

Source inspected: the existing Savvy Portal Next.js 14, TypeScript and Tailwind checkout. The previous Team Hub build is a separate Vite demo. The pasted brief changes the visual approach to procedural 3D. The previously supplied six-page blueprint describes the earlier image-based approach. No additional PRD was included with this message.

| Area | Existing portal source |
| --- | --- |
| Employees | `PortalUser` provides email, role, team and title. `EmployeeDetails` contains names and private HR data. A Team Pulse projection should select only approved display fields. |
| Tasks and assignments | `BoardTask` owns progress, due date, completion and soft deletion. `TaskAssignee` records owners and collaborators by email. Board reports already account for legacy work and migrated records. Reuse that logic if historic totals are needed. |
| Clients and projects | `BoardTask` belongs to a `BoardGroup` and `Board`. A board can link to a `Project` and a client-scoped `ClientProject`. |
| Task statuses | Status keys are board-specific. Use status categories and `TaskReviewRequest` instead of hard-coding labels. `TaskActivity` and `TaskHelpRequest` already provide recorded events and open help requests. |
| Authentication | NextAuth with Microsoft Entra ID. Reuse the portal session and board permissions for the management route. The TV route needs a separate, redacted projection and display authorisation. |
| Supabase and Realtime | No Supabase client or Realtime subscription was found in this checkout. Prisma uses PostgreSQL and the existing private notification transport is Pusher. A live adapter can use authorised Pusher invalidation with a fresh server-side snapshot. |
| Attendance and meetings | `WorkDay` and `WorkDayEvent` already record clock and break state. Graph meeting and attendee records exist, but an invitation alone does not establish active participation. Use an explicit recorded signal. |

## Phase 1 assumptions

The personal Team Hub repository provides the isolated preview. The procedural scene is written as a typed React component so it can move into the Next.js portal without bringing over the Vite shell. Use fictional people and seats for the first phase. No database changes are needed for the office preview. The director will use recorded states and treat idle gestures as cosmetic.

## Phase 1 preview

The Vite dashboard now embeds the TypeScript procedural scene. The layout owns the room and activity anchors. Demo characters appear in the appropriate static pose for their current status, and offline desks retain an empty chair and a dark monitor. React Three Fiber handles drawing, with a capped pixel ratio, a reduced motion setting and rendering paused while the document is hidden.

Chrome displayed the WebGL office and the demo member controls updated the Team Overview. Character movement, a live portal adapter and the authenticated TV route are later phases. The existing Next.js portal checkout has not been modified.
