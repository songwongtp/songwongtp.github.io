## Cross-chain messages and oracle proofs

BandChain receives requests for external data and makes its results available to other blockchain networks. I worked on the Go implementation, particularly integration with IBC and EVM networks.

I added validation and regression tests for IBC messages and packets, including failed requests, and implemented and tested parts of the proof-generation logic used to share BandChain's oracle results with EVM-compatible networks.

## Protocol integration

My other contributions included the BandChain RPC client, shared result types for cross-chain packets and updates to application and module integration during the Cosmos SDK upgrade.

I also helped plan work within the backend and chain engineering team and conducted live technical interviews.

## Sending prices to EVM networks

Band already had a live service that relays prices from BandChain to EVM
networks. I designed the structure of a new version, wrote the first skeleton
and delegated the rest to a junior engineer.

## Related projects

I contributed to the [IBC relayer](/projects/band-relayer/) and the [OWASM runtime](/projects/owasm/), where I added functions for reading block times and turned a teammate’s VRF proof of concept into tested runtime code.
