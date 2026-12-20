## Recovering interrupted transactions

As Backend Lead, I directly own the Deposit repository. External transactions may finish even when the service that submitted them has restarted or lost its connection. I built Go workers for processing transactions and reconciling their status, including recovery from saved state, retries and tests for failure cases.

## Keeping state consistent

Multiple workers can compete for the same resources, and retrying an operation adds further complexity. I implemented transactional resource accounting in PostgreSQL, added schema migrations and persisted retry decisions so that the service could resume work from durable state.

## Faster integration tests

Repeated database migrations made the integration suite expensive to run. I initiated a discussion with the backend team about improving test performance, and we worked together on database setup and CI parallelization.

I introduced reusable migrated PostgreSQL templates, preserving test isolation and migration checks while shortening local test runs. I also refined the team's CI partitioning, including splitting the store tests into separate shards.
