## Measuring oracle execution

The OWASM runtime runs WebAssembly scripts that BandChain uses to fetch and process oracle data. I added separate timings for script preparation and execution so developers could understand where an oracle script spends its time.

I updated the Go and Rust runtime interfaces to return the timings, integrated the timing data into BandChain and updated the runtime tests.
