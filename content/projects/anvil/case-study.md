## Usage billing and Stripe

I designed Anvil’s usage-based billing component in Go. It uses Stripe and tracks usage, costs and resource changes in PostgreSQL. I worked on billing data migrations and reconciliation across billing periods.

I validated draft invoices against expected usage, including scenarios where resources were added or removed during a billing period.

## Managing rollup infrastructure

Anvil helps teams deploy and operate application-specific rollups in Initia’s Interwoven Stack. It manages Kubernetes-backed infrastructure and access to node and indexing services for EVM, MoveVM and WasmVM environments.

I worked on the Go backend, extending deployment and maintenance-state handling and integrating rollup indexer services, including support for multiple endpoints.
