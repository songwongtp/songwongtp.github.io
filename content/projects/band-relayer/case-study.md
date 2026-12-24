## Integrating BandChain with IBC

I adapted an IBC relayer so it could read BandChain's events and relay the corresponding packets to another network. My work included BandChain-specific configuration, extracting packet sequences from events and updating how the relayer reads blocks.

I also refactored the script used to test integrations between two chains. The integration and packet sequence changes were merged into the public relayer repository.

Working within the chain engineering team, I designed the structure of a new relayer feature, created the initial skeleton and delegated implementation tasks to junior engineers.
