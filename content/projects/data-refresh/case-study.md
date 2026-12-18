## Refreshing external data

The Initia API periodically fetches registry and pricing information for downstream applications. I worked on the scheduled refresh pipeline, batching requests and limiting concurrent external requests.

Because failure during a refresh can leave consumers with incomplete data, I added handling to retain the last valid snapshot when a refresh fails and used database transactions when applying updates.
