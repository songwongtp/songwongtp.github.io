## Integrating BandChain with IBC

I adapted an IBC relayer so it could read BandChain's events and relay the corresponding packets to another network. My work included BandChain-specific configuration, extracting packet sequences from events and updating how the relayer reads blocks.

For integration testing, I refactored the script used to test two chains together. The integration and packet sequence changes were merged into the public relayer repository.

Working within the chain engineering team, I designed the structure of a new relayer feature, created the initial skeleton and delegated implementation tasks to a junior engineer.

## A fix for the original relayer

Band's relayer was based on the open-source Cosmos relayer. While working on
it, I fixed a bug in how it relayed messages. Each message needs a proof that
matches a block header, but the relayer could fetch the proof for one block and
send the header for another. I made both use the same block. The
[fix](https://github.com/cosmos/relayer/pull/490) was merged in April 2021 and
released in version 0.9.3.
