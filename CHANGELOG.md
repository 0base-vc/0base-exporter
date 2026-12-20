# Changelog

- Add Limonata testnet collector using Cosmos profiles, 18-decimal amounts and fresh CometBFT health metrics.

All notable changes to this project are documented here.

The format follows Keep a Changelog and this repository uses Semantic Versioning for tagged releases.

## [Unreleased]

### Added

- FLOP testnet node, DA health and finalized validator membership metrics.

- Canopy mainnet `canopy_validator_missed_blocks{validator}`: the validator's
  non-signers counter for the current non-sign window, for missed-block rate alerts.

- IceRoot testnet relay health, sync, tip, target and finalized height metrics.

- Pharos mainnet validator owner unclaimed rewards and commission-rate metrics.

- Live PSR auction bid, minimum bid, margin, epoch, timestamp and availability
  metrics using SDK 0.6.7. Fresh background calculations support Alpenglow vote
  rewards and do not use published scoring as a live-alert fallback.

- Optional fresh FireBAM native metrics for Solana mainnet/testnet through
  `FIREBAM_METRICS_URL`, preserving native names and exposing scrape health.

- Mersennet testnet RPC, peer and validator proposal metrics, and an optional metrics listener IP.

- SphereNet testnet collector: cluster-only JSON-RPC health, slot/epoch,
  peer, validator, version, genesis, and shred-version metrics.

- Push Chain Donut testnet collector using the shared Cosmos v1 profile, fixed
  18-decimal upc amounts, and local/reference health and app-hash metrics.
- HashKinetics testnet collector: fresh RPC health, reference height/state checks, validator root identity, and one-time signing-key budget metrics.

- Typed runtime configuration with `CHAIN`-based collector selection and legacy `BLOCKCHAIN` compatibility.
- OSS baseline files: MIT `LICENSE`, contribution policy, security policy, code of conduct, issue templates, PR template, Husky hooks, ESLint, Prettier, and GitHub Actions.
- Open source operations docs for collector additions, metrics compatibility, releases, repository operations, support, maintainers, and governance.
- Dependabot, CodeQL, dependency review, and OpenSSF Scorecard workflows.
- Characterization, unit, integration, and smoke tests for runtime config, transport caching, decimal helpers, Tendermint profiles, and server behavior.
- Shared collector modules for Cosmos/Tendermint, Solana, and EVM-oriented runtimes.
- Example environment files under `examples/env/`.
- Gno.land operator balance and rolling validator signing metrics.
- Gno.land mainnet collector profile through `CHAIN=gnoland` while preserving `gnoland-testnet` compatibility.

### Changed

- Restore Solana Marinade bid references from the latest published auction when
  validator credits are unavailable; add the 5% staking / 10% MEV scenario and
  expose the reference epoch. The bid reference now describes a published auction,
  not a live auction prediction; update dashboard and alert interpretations.

- Collector bootstrap now validates required environment variables before startup.
- README and issue / pull request templates now guide contributors through compatibility, safety, and validation expectations.
- Prometheus metric timing instrumentation is opt-in through `ENABLE_PROM_PERF`.
- Berachain ERC20 discovery now skips gracefully when `ALCHEMY_API_KEY` is not configured.
- Solana collectors now receive wallet addresses through the factory instead of reading `process.env` directly.
- **Breaking:** `solana_cluster_required_versions` now exposes the Firedancer minimum version as `min_version_firedancer`; update queries that use `min_version_frankendancer`.

### Fixed

- Solana cluster required version metrics now read the full Firedancer minimum version instead of the Frankendancer-compatible version field.
- `/metrics` now returns HTTP 500 when collection fails instead of silently masking request errors.
- Concurrent cached HTTP requests are deduplicated to reduce duplicate network calls.
