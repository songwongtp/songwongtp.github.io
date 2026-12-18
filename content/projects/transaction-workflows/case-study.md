## Recovering interrupted transactions

External transactions may finish even when the service that submitted them has restarted or lost its connection. I built Go workers for processing transactions and reconciling their status, including recovery from saved state, retries and tests for failure cases.

## Keeping state consistent

Multiple workers can compete for the same resources, and retrying an operation adds further complexity. I implemented transactional resource accounting in PostgreSQL, added schema migrations and persisted retry decisions so that the service could resume work from durable state.

## Faster integration tests

Repeated database migrations made the integration suite expensive to run. I changed test setup to reuse migrated PostgreSQL templates while preserving isolation between tests and coverage of the migration paths.

The revised setup reduced local test runtime. I also split CI tests into separate groups and verified complete test coverage.
