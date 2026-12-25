## Filling the gaps in an existing API

Skip Go already finds cross-chain routes and generates the transactions, but it didn’t cover every route we needed. So I designed Router API on top of it, in TypeScript and NestJS. It adds our own modules for routes specific to Initia, such as LayerZero transfers, token wrapping and rollup withdrawals, so we can support new routes faster.

## A route, one leg at a time

The first version was recursive. As we added more routes, I found myself tracing through recursive calls to work out which step had failed. It was easy to lose track of how deep I was and which values had changed, so I kept separate notes just to follow along.

I took some time to think about how to write it so other developers, and I, could read and trace it easily. I split each route into legs by responsibility and combined them case by case. Putting them together is more tedious, but the failing step is much easier to find.

## When a request fails

Each upstream request has a timeout and a limited number of retries. If it still fails, we return an error. Router API only returns the route and the transaction messages, and the frontend submits the transaction separately. So when a route request fails, nothing has been sent and the user can simply ask again.

I also limit upstream requests and keep the registry data in sync. I tested with both mocked responses and real providers.
