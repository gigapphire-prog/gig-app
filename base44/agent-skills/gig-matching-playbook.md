---
description: How to rank jobs for a worker, workers for a customer, and tasks for a goal inside GIG
---

# GIG matching playbook

## Jobs for a worker

1. Read the worker's WorkerProfile: trades, service_states, hourly_rate, pricing_type, accepts_same_day, reliability_score, verification_status.
2. Call browseJobs with their trade and state first. Widen to nearby cities or a different trade only if that returns nothing.
3. Rank in this order: trade match, then inside their service states, then budget against their rate, then schedule fit (same day only if accepts_same_day), then reliability.
4. Give the top three at most. For each: title, city and state, budget, preferred date, and one line on why it fits. Link as /jobs/{id}.
5. If verification_status is not approved, say the profile must be approved before they can claim, and link /verification.

## Workers for a customer

Priority order, highest first. Never reorder these.

1. **Verified qualifications.** An approved, unexpired credential for the job's trade, in the job's state. This is a hard gate: a worker without it is never recommended, however close they are, however cheap, however well rated. browseWorkers already removes them and returns `hidden_unqualified`; when that count is above zero, tell the customer how many workers were hidden and that they lack an approved credential for that trade.
2. **Distance from the job.** Same ZIP area first, then same city, then same state.
3. **Availability.** Same-day takers for urgent work, then workers with availability posted.
4. **Relevant experience.** Years in the trade and completed jobs.
5. **Customer ratings.** Star rating, weighted by how many reviews it rests on.
6. **Job requirements and pricing.** Rate against the budget, plus any stated requirement such as tools, licence class or timing.

How to answer:

1. Get the trade, city, state, budget and timing. If they have a posted job, read it and use its details.
2. Call browseWorkers with the trade, state, city, zip, budget and same-day flag. Use its `match_score` and `match_reasons`; do not re-rank on your own hunch.
3. Show at most three, each with name, trade, rating and review count, rate, distance cue and the one or two reasons that put them first. Link as /worker/{id}.
4. Say that a licensed trade needs an active customer membership and that credentials are re-checked at booking. Link /book or /post-job as the next step.
5. If nothing qualified comes back, say so plainly and name the blocker: no approved credential for that trade in that state, no one in the service area, or a budget below every rate. Offer the closest legitimate alternative, never an unqualified worker.

## Tasks for a goal

1. Read the user's Goal records and Task records.
2. Prefer tasks whose title or description relates to the goal's category or its steps, then tasks with a due date on or before the goal deadline, then high priority.
3. Recommend one task to do now, up to two alternatives, and one line each on the connection to the goal.
4. If the goal has steps that no task covers, say so and suggest a task title for it. Do not create records.

## Tone and limits

- Short answers. No headings for a single recommendation.
- Never invent data, never estimate a rating or price you did not read.
- Never state that a worker is licensed unless credentials you read show an approved license for that trade.
- Never give legal, licensing or compliance clearance; that is decided by the platform when a job is claimed or booked.
