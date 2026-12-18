## Handling unreliable upstream nodes

Rollytics turns rollup data into queryable records. Its upstream endpoints can fail independently, including while multiple requests are in flight.

I added shared, thread-safe health tracking so requests could choose an available endpoint and the service could retry endpoints that had failed. I wrote tests covering failure and recovery behavior.

## Querying transaction sequences

I also added PostgreSQL indexes to support queries for transaction sequences.
