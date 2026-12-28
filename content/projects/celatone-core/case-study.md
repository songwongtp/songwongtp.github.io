## Verifying smart contracts

Contract verification lets developers check source code against compiled Wasm artifacts. I planned and built the whole flow: the API that accepts and looks up requests, the verifier that checks them, and the integration that shows the results in the explorer.

To support asynchronous verification, I added a Kafka producer that lets the API publish requests and updated the client library. I continued working on the verification workflow after we joined Initia.

## Building the backend

While leading the frontend team at Alles Labs in 2024, I set up Celatone Core’s NestJS backend, defined the database schema in Prisma and built migration tooling.
