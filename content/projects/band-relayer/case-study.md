## Integrating BandChain with IBC

I adapted an IBC relayer so it could read BandChain's events and relay the corresponding packets to another network. My work included BandChain-specific configuration, extracting packet sequences from events and updating how the relayer reads blocks.

For integration testing, I refactored the script used to test two chains together. The integration and packet sequence changes were merged into the public relayer repository.

Working within the chain engineering team, I designed the structure of a new relayer feature, created the initial skeleton and delegated implementation tasks to a junior engineer.
