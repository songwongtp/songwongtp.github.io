## Turning events into queryable data

The indexer receives blockchain events and transforms them into records that applications can query in PostgreSQL. I began working on the Go service in 2025 as a Backend Engineer at Initia, implementing processors for blocks, accounts, validators and governance.

I continued working on the indexer as backend lead, refactoring event processing, adding retries and updating database schemas. One migration widened the integer type used for block heights so the schema could accommodate longer-lived networks.

## Keeping resource usage predictable

Transaction responses vary considerably in size. Limiting a cache by the number of entries can therefore leave its memory usage unpredictable. I added a byte-bounded LRU cache for transaction responses and limited concurrent requests to upstream services.

I also moved pagination for selected queries into SQL, preserving ordering and counts as the query behavior changed. Applying the limits in the database reduces how many records the API needs to retrieve for each page.
