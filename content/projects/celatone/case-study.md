## Building Celatone

As a founding member of Alles Labs, I led our four-person frontend team as we built an explorer for developers to work with smart contracts and look up blockchain data. I designed the repository structure and chose tools the team could maintain, continuing to build features while planning and delegating work.

As the product grew, I refactored shared React components and tables, bringing related code together to reduce duplication and circular imports. Developing the explorer also meant working with blockchain engineers to agree on the data our APIs needed to return and coordinating delivery with them.

## Expanding to more networks

Supporting Terra, Osmosis, Neutron, Sei and Initia meant dealing with different transaction types, data sources and contract interfaces. Alongside the network integrations, I built reusable React components and implemented dynamic theming so we could adapt the look of the explorer for each network.

By June 2024, Celatone served five paying networks. In May 2024, Celatone’s analytics properties reported a combined 73,119 monthly active users. The count excluded documentation and wasn’t deduplicated across properties.

## Developer tools

I worked on the interfaces for inspecting, querying and interacting with smart contracts. These tools brought contract metadata, query inputs and responses into the explorer, making common tasks available directly in the browser.

I also built NestJS APIs to combine indexed records with live responses from blockchain nodes, with pagination and network-specific queries. My work on the related backend and contract verification service is covered in [Contract Verification](/projects/celatone-core/).

## Continuing at Initia

After Initia acquired Alles Labs in 2024, the explorer became Initia Scan. I continued leading the former Alles frontend team during the initial transition, developing contract tooling and contributing to its EVM expansion, including support for EVM transactions, contract interfaces and verification.

The current explorer supports different execution environments, with dedicated tools for publishing Move modules and working with CosmWasm contracts.
