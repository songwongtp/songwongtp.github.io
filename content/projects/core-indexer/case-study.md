## One processor per module

Blockchain modules such as accounts, governance and validators each produce their own events. The team designed the indexer together, and I designed and built the processor structure: each module has its own processor behind a shared interface, so its logic stays separate. I also added retries and moved block heights to a larger integer type.

## The cache counted entries, not size

The API’s memory kept spiking. The cache held up to 10,000 responses, but some were far larger than others, so its memory use was unpredictable.

I replaced it with an LRU cache limited by total bytes. Each response takes up space according to its size. When the cache is full, the least recently used ones are removed until the new one fits, and anything larger than the whole cache isn’t stored. We watched it closely for a week after deploying. The spikes stopped and haven’t come back.

## What I’d do differently

The API uses offset pagination, which gets slower the deeper you page. I’d use a cursor that points to the last record instead.
