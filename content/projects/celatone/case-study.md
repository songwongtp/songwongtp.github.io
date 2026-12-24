## Building Celatone

As a founding member of Alles Labs, I led our four-person frontend team. We built an explorer where developers could work with smart contracts and look up blockchain data. I designed the repository structure and chose tools we could maintain. I kept building features alongside planning and delegating the work.

As the product grew, I refactored shared React components and tables. I brought related code together to reduce duplication and circular imports. I worked with blockchain engineers on the data our APIs needed to return and coordinated delivery with them.

## Expanding to more networks

Supporting Terra, Osmosis, Neutron, Sei and Initia meant dealing with different transaction types, data sources and contract interfaces. I worked on the network integrations and built React components we could reuse. Dynamic theming let us adapt the look of the explorer for each network.

By June 2024, Celatone served five paying networks. Its analytics properties reported a combined 126,228 monthly active users in January 2024 and 73,119 in May 2024. The counts exclude documentation and were not deduplicated across properties.

## Developer tools

I worked on the interfaces for inspecting, querying and interacting with smart contracts. These tools brought contract metadata, query inputs and responses into the explorer, making common tasks available directly in the browser.

I also built NestJS APIs to combine indexed records with live responses from blockchain nodes, with pagination and network-specific queries. My work on the related backend and contract verification service is covered in [Celatone Core](/projects/celatone-core/).

## Continuing at Initia

After Initia acquired Alles Labs in 2024, the explorer became Initia Scan. I continued leading the former Alles frontend team during the initial transition, developing contract tooling and contributing to its EVM expansion, including support for EVM transactions, contract interfaces and verification.

The current explorer supports different execution environments, with dedicated tools for publishing Move modules and working with CosmWasm contracts.
