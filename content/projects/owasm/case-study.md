## Letting scripts read the time

The OWASM runtime runs the WebAssembly scripts BandChain uses to fetch and process oracle data. A script runs in two phases: it prepares a request for data, then executes once the data comes back.

I added two functions so a script can read the block time of each phase. The execution time only exists once execution starts, so asking for it earlier returns an error. I added them to the Rust runtime and the Go interface, connected them to BandChain and wrote tests.

## Coordinating the randomness work

A verifiable random function (VRF) produces a random value along with a proof, so anyone can check that the value wasn’t tampered with. I coordinated the implementation of the verification code with another senior engineer. We also worked with an external advisor, and I joined regular meetings to go through progress and security.
