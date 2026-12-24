## Building Celatone

As a founding member of Alles Labs, I led a four-person frontend team. We built an explorer that brought blockchain data and smart contract developer tools into one interface. I designed the frontend repository structure, chose tools the team could maintain, and kept building features while planning and delegating work.

As the product grew, I refactored shared React components, consolidated duplicated functionality and addressed circular imports. I worked with the blockchain engineers on API requirements and coordinated delivery across the two disciplines.

## Expanding to more networks

Supporting Terra, Osmosis, Neutron, Sei and Initia meant dealing with different transaction types, data sources and contract interfaces. I developed shared React components, worked on network integrations and introduced dynamic theming to reuse the explorer UI across chains.

By June 2024, Celatone served five paying networks. Its analytics properties reported a combined 126,228 monthly active users in January 2024 and 73,119 in May 2024. The counts exclude documentation and were not deduplicated across properties.

## Developer tools

I worked on the interfaces for inspecting, querying and interacting with smart contracts. These tools brought contract metadata, query inputs and responses into the explorer, making common tasks available directly in the browser.

The developer experience extended beyond the frontend. I also built APIs in NestJS that combined indexed records with live blockchain node responses, including pagination and network-specific queries. My work on the related backend and contract verification service is covered in [Celatone Core](/projects/celatone-core/).

## Continuing at Initia

After Initia acquired Alles Labs in 2024, the explorer became Initia Scan. I continued leading the former Alles frontend team during the initial transition, developing contract tooling and contributing to its EVM expansion, including support for EVM transactions, contract interfaces and verification.

The current explorer supports different execution environments, with dedicated tools for publishing Move modules and working with CosmWasm contracts.
