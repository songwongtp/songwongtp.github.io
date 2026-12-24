## Connecting routing providers

I designed Router API in TypeScript and NestJS so applications could compare routes from external providers and build transactions across blockchain networks.

As integrations grew, I found it harder to trace which step had failed in the original recursive implementation. I split route composition into modules that handle individual legs and combine them. That made it easier to locate the failing step when debugging.

## Handling provider failures

The service relies on external systems that can become unavailable or return incomplete information. I added fallback between routing providers, set limits on upstream requests and worked on keeping the registry data used by the service in sync.
