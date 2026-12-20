## Connecting routing providers

Router API was one of the first services I worked on after moving into backend engineering, and I now directly own it as Backend Lead. Its job is to bring together routes from external providers so applications can compare costs and construct transactions across blockchain networks.

I built and maintained the NestJS service in TypeScript, integrated routing providers and worked on turning provider responses into multi-step transactions.

## Handling provider failures

The service relies on external systems that can become unavailable or return incomplete information. I added fallback between routing providers, set limits on upstream requests and worked on keeping the registry data used by the service in sync.
