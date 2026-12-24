## Connecting routing providers

I designed Router API in TypeScript and NestJS so applications could compare routes from external providers and build transactions across blockchain networks.

As we integrated more providers, I found myself tracing through recursive calls to work out which step had failed. By splitting route composition into modules that handle individual legs and combine them, I made the failing step easier to find.

## Handling provider failures

The service relies on external systems that can become unavailable or return incomplete information. I added fallback between routing providers, set limits on upstream requests and worked on keeping the registry data used by the service in sync.
