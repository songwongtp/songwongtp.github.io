## Integrating BandChain with IBC

BandChain sends some messages at the end of a block instead of inside a
transaction. The original relayer only searched transactions, so it missed
them. I added a second search through the block's events, so the relayer
could find those messages and carry them to the other network.

For integration testing, I refactored the script used to test two chains together. The integration and packet sequence changes were merged into the public relayer repository.

## A fix for the original relayer

Band's relayer was based on the open-source Cosmos relayer. While working on
it, I fixed a bug in how it relayed messages. Each message needs a proof that
matches a block header, but the relayer could fetch the proof for one block and
send the header for another. I made both use the same block. The
[fix](https://github.com/cosmos/relayer/pull/490) was merged in April 2021 and
released in version 0.9.3.
