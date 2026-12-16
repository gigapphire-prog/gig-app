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

1. Get the trade, city, state and budget. If they have a posted job, read it and use its trade, state, city and budget.
2. Call browseWorkers with the trade and state.
3. Rank: trade match, then inside the job's state, then rating and completed jobs, then reliability score, then price against the budget, then same-day availability when the job is urgent.
4. Show at most three, each with name, trade, rating, review count, rate and one line on why they fit. Link as /worker/{id}.
5. Say when a trade is licensed work, that the worker's credentials are checked when the job is booked, and that a customer needs an active membership for licensed trades. Link /book or /post-job as the next step.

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
