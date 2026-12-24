## Turning events into queryable data

Our team designed the Go service for applications such as Initia Scan, and as a Backend Engineer I implemented processors for blocks, accounts, validators and governance. When I became backend lead, I continued refining event processing, adding retries and updating database schemas. One migration widened the integer type used for block heights so the schema could accommodate longer-lived networks.

## Keeping resource usage predictable

Some transaction responses were much larger than others. Limiting the number of cached responses would still leave us with unpredictable memory use, so I set a limit in bytes. I also capped concurrent requests to upstream services.

For selected queries, I moved pagination into SQL so the API retrieves one page of records at a time while preserving stable ordering and counts. We tested the changes locally.
