## Bills that reflect resource changes

I designed Anvil’s usage-based billing component in Go, integrating Stripe and using PostgreSQL to track usage, costs and resource changes. My work also included billing data migrations and reconciliation across billing periods.

Because resources can be added or removed partway through a billing period, I checked draft invoices against expected usage to make sure those changes were reflected correctly.

## Infrastructure for application-specific blockchains

Anvil helps teams deploy and operate application-specific rollups in Initia’s Interwoven Stack. It manages Kubernetes-backed infrastructure and access to node and indexing services for EVM, MoveVM and WasmVM environments.

I worked on the Go backend, extending deployment and maintenance-state handling and integrating rollup indexer services, including support for multiple endpoints.
