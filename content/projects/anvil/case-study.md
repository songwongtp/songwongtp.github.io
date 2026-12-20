## Managing rollup infrastructure

Anvil was built as a control plane for deploying and operating application-specific rollups in Initia's Interwoven Stack. Teams could choose EVM, MoveVM or WasmVM, while the platform managed Kubernetes-backed infrastructure and access to node and indexing services.

I worked on the Go backend, extending deployment and maintenance-state handling and integrating rollup indexer services, including support for multiple endpoints.

## Usage billing and Stripe

Managed infrastructure needs billing that accounts for the resources deployments use throughout their lifecycle. I directly own Anvil's billing components and developed the Go integration of usage and cost data with Stripe, including customer and billing records, pricing calculations, persistence in PostgreSQL and test coverage.

As the billing system evolved, I worked on migrating billing data and reconciling recorded usage across a billing period. I updated the reconciliation and billing tests so usage calculations and billing records could be checked consistently.
