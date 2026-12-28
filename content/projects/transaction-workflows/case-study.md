## As simple as an exchange deposit

On an exchange, you send funds to an address and they show up in your
account. Deposit does the same for Initia: you send funds to an address and
the service does the rest. I built it on top of
[Router API](/projects/routing-api/).

## Did the transfer go through?

A transfer can go through even if we never get a response. If we just tried again, we might send it twice. When I designed Deposit in Go, I built workers that check whether a transfer already completed before resuming interrupted work.

Only failures we recognize are retried automatically, up to a limit. Anything unknown goes straight to a person, so we don’t retry something we shouldn’t. A known failure reaches a person only after its retries run out, so manual and automatic work don’t overlap. We started with a few known cases and added more over time.

## One account in order, many accounts at once

Transactions from the same blockchain account carry a sequence number, called a nonce. If two workers send from one account at the same time, those numbers can clash and a transaction fails. So each account processes its deposits one by one, while different accounts run in parallel.

## The database has to match what really happened

A deposit’s status works like a state machine: from each status, it can only move to the next ones the graph allows. The database update checks the current status first, so it only succeeds if that move is still valid.

We also store the receipt for each step and the latest error. When a deposit gets stuck, we can follow it step by step to find the cause. In tests, we created the failures we expected and checked that the retry logic handled them correctly.

## What kept breaking

Five kinds of failure kept coming back after launch: fees that spiked, a
stuck transaction that blocked the ones behind it, two different problems
with prices moving mid-transfer, and transfers that timed out between
networks. I traced and fixed them one by one until those alerts stopped.

## Why database setup slowed CI

When integration tests were taking too long, I suggested investigating where the time was going. We found that many tests repeated the same database setup.

To avoid repeated setup, I introduced reusable PostgreSQL templates with migrations already applied and helped refine how we split the tests in CI, keeping test isolation and migration checks. The team also changed test selection to run relevant tests on pull requests and the full suite after merging.

| Context | Workload | Reported reduction |
| --- | --- | ---: |
| Local benchmark | Full suite with race detection | 55% |
| Local benchmark | Store test suite | 75% |
| Team CI changes | Median feedback time for the full suite on the main branch | 52% |
| Team CI changes | PR workflow turnaround for changed packages | 71% |

The two hosted CI comparisons cover different test workloads.

## What I’d do differently

The first version assumed a deposit was a single transaction. Later, some routes needed several, so we had to change both the logic and the database states. Next time I’d avoid tying the first design so closely to one case.
