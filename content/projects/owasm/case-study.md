## Letting scripts read the time

The OWASM runtime runs the WebAssembly scripts BandChain uses to fetch and process oracle data. A script runs in two phases: it prepares a request for data, then executes once the data comes back.

I added two functions so a script can read the block time of each phase. The execution time only exists once execution starts, so asking for it earlier returns an error. I added them to the Rust runtime and the Go interface, connected them to BandChain and wrote tests.

## From proof of concept to runtime

A verifiable random function (VRF) produces a random value along with a proof, so anyone can check that the value wasn’t tampered with. Another senior engineer wrote a proof of concept for the verification. I turned it into Rust code for the OWASM runtime, made it callable from oracle scripts and tested it. I also joined regular meetings with an external advisor to go through progress and security. I planned and communicated the timeline for this work too.
