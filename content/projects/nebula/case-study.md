## Decentralized indices

Nebula was a protocol under development on Terra. Its asset baskets, called clusters, were designed around target allocations, with smart contracts using incentives and penalties to encourage rebalancing. I contributed to the Rust/CosmWasm contracts in 2022.

## Rebalancing and rewards

I added queries for rebalancing penalties and portfolio imbalances, along with the response types and tests. This made penalty information available to callers before they exercised the related contract operations.

I also fixed a discrepancy between the rewards returned by queries and the amounts users could withdraw. I added regression tests for reward logic and updated staking, oracle and incentive custody tests and fixtures.

## Contract interfaces

I documented messages and interfaces for the cluster, governance, staking, incentive, custody and oracle contracts. I proposed separating rebalancing and arbitrage operations from incentive accounting, with tests for scenarios where no incentives applied. The proposal remained unmerged. The other described changes were merged while the protocol was in development.
