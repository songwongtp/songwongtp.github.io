## Turning events into queryable data

Core Indexer turns blockchain events into PostgreSQL records that applications such as Initia Scan can query. Our team designed the Go service. As a Backend Engineer, I implemented processors for blocks, accounts, validators and governance.

I continued working on the indexer as backend lead, refactoring event processing, adding retries and updating database schemas. One migration widened the integer type used for block heights so the schema could accommodate longer-lived networks.

## Keeping resource usage predictable

Some transaction responses contain far more data than others, so a limit on the number of entries still lets the cache grow when it holds large responses. I bounded the response cache by bytes and capped concurrent requests to upstream services.

I moved pagination for selected queries into SQL so the API retrieves only the records for each page, with stable ordering and counts. We tested the changes locally.
