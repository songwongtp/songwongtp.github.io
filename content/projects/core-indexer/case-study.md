## Turning events into queryable data

Our team designed the Go service for applications such as Initia Scan. As a Backend Engineer, I implemented processors for blocks, accounts, validators and governance.

I continued working on the indexer as backend lead, refactoring event processing, adding retries and updating database schemas. One migration widened the integer type used for block heights so the schema could accommodate longer-lived networks.

## Keeping resource usage predictable

Some transaction responses were much larger than others. Limiting the number of cached responses would still leave us with unpredictable memory use, so I set a limit in bytes. I also capped concurrent requests to upstream services.

I moved pagination for selected queries into SQL so the API retrieves just one page of records at a time. I kept ordering stable and preserved counts. We tested the changes locally.
