import Limonata from "../availables/testnet/limonata";
import AtomOne from "../availables/atomone";
import Canopy from "../availables/canopy";
import Berachain from "../availables/berachain";
import Pharos from "../availables/pharos";
import Flop from "../availables/testnet/flop";
import IceRoot from "../availables/testnet/iceroot";
import Hashkinetics from "../availables/testnet/hashkinetics";
import Gnoland from "../availables/gnoland";
import { createRequire } from "module";
import * as path from "path";
import Mitosis from "../availables/mitosis";
import Monad from "../availables/monad";
import Solana from "../availables/solana";
import Tendermint from "../availables/tendermint";
import TendermintTgrade from "../availables/tendermint-tgrade";
import TendermintUmee from "../availables/tendermint-umee";
import TendermintV1 from "../availables/tendermint-v1";
import TendermintV1beta1 from "../availables/tendermint-v1beta1";
import TerraV2 from "../availables/terra-v2";
import Terra from "../availables/terra";
import InitiaTestnet from "../availables/testnet/initia";
import MitosisTestnet from "../availables/testnet/mitosis";
import MonadTestnet from "../availables/testnet/monad";
import Mersennet from "../availables/testnet/mersennet";
import PushTestnet from "../availables/testnet/push";
import RitualTestnet from "../availables/testnet/ritual";
import SolanaTestnet from "../availables/testnet/solana";
import SphereNetTestnet from "../availables/testnet/spherenet";
import StoryTestnet from "../availables/testnet/story";
import type TargetAbstract from "../target.abstract";
import type { ChainProfile, CollectorContext } from "./types";

export const CUSTOM_BLOCKCHAIN_CHAIN_ID = "__custom_blockchain__";

type LegacyCollectorConstructor = new (
  existMetrics: string,
  apiUrl: string,
  rpcUrl: string,
  addresses: string,
  validator: string,
) => TargetAbstract;

function normalizeChainToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/^src\//, "")
    .replace(/^dist\//, "")
    .replace(/\.(ts|js)$/, "");
}

function createFactory(
  Collector: new (
    existMetrics: string,
    apiUrl: string,
    rpcUrl: string,
    addresses: string,
    validator: string,
  ) => TargetAbstract,
) {
  return ({ config }: CollectorContext) =>
    new Collector(
      config.existingMetricsUrl,
      config.apiUrl,
      config.rpcUrl,
      config.collectorAddresses,
      config.collectorValidator,
    );
}

function createSolanaFactory(
  Collector: new (
    existMetrics: string,
    apiUrl: string,
    rpcUrl: string,
    votes: string,
    identities: string,
    walletAddresses?: string,
    firebamMetricsUrl?: string,
    exporterPort?: number,
  ) => TargetAbstract,
) {
  return ({ config }: CollectorContext) =>
    new Collector(
      config.existingMetricsUrl,
      config.apiUrl,
      config.rpcUrl,
      config.collectorAddresses,
      config.collectorValidator,
      config.env.ADDRESS?.trim() ?? "",
      config.env.FIREBAM_METRICS_URL?.trim() ?? "",
      config.port,
    );
}

function createSphereNetFactory() {
  return ({ config }: CollectorContext) =>
    new SphereNetTestnet(
      config.existingMetricsUrl,
      config.apiUrl,
      config.rpcUrl,
      config.collectorAddresses,
      config.collectorValidator,
      config.env.GENESIS_HASH ?? "",
      config.env.SHRED_VERSION ?? "",
    );
}

function createPharosFactory() {
  return ({ config }: CollectorContext) =>
    new Pharos(
      config.existingMetricsUrl,
      config.apiUrl,
      config.rpcUrl,
      config.collectorAddresses,
      config.collectorValidator,
      config.env.EVM_API_URL?.trim() ?? "",
    );
}

export function resolveLegacyCustomModulePath(modulePath: string): string {
  const runtimeRequire = createRequire(__filename);
  if (!path.isAbsolute(modulePath) && !modulePath.startsWith(".")) {
    try {
      return runtimeRequire.resolve(modulePath);
    } catch {
      // Fall through to the legacy relative-path resolution below.
    }
  }

  const basePath = path.isAbsolute(modulePath)
    ? modulePath
    : path.resolve(__dirname, "..", modulePath);
  const candidates = [basePath];

  if (basePath.endsWith(".ts")) {
    candidates.push(basePath.replace(/\.ts$/, ".js"));
  } else if (!path.extname(basePath)) {
    candidates.push(`${basePath}.js`, `${basePath}.ts`);
  }

  for (const candidate of candidates) {
    try {
      return runtimeRequire.resolve(candidate);
    } catch {
      // Try the next legacy path variant.
    }
  }

  return runtimeRequire.resolve(basePath);
}

function createLegacyCustomCollector({ config }: CollectorContext): TargetAbstract {
  if (!config.rawChainInput) {
    throw new Error("Missing legacy BLOCKCHAIN module path");
  }

  const runtimeRequire = createRequire(__filename);
  const modulePath = resolveLegacyCustomModulePath(config.rawChainInput);
  const imported = runtimeRequire(modulePath) as
    { default?: LegacyCollectorConstructor } | LegacyCollectorConstructor;
  const Collector = (
    "default" in imported && imported.default ? imported.default : imported
  ) as LegacyCollectorConstructor;

  return new Collector(
    config.existingMetricsUrl,
    config.apiUrl,
    config.rpcUrl,
    config.collectorAddresses,
    config.collectorValidator,
  );
}

export const CHAIN_PROFILES: ChainProfile[] = [
  {
    id: "limonata-testnet",
    family: "cosmos",
    description: "Limonata testnet Cosmos staking and CometBFT health (18 decimals)",
    aliases: ["limonata", "testnet/limonata"],
    legacyModulePaths: ["./availables/testnet/limonata.ts"],
    requiredEnv: ["API_URL", "RPC_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL"],
    factory: createFactory(Limonata),
  },
  {
    id: "flop-testnet",
    family: "hybrid",
    description: "FLOP testnet finalized validator and DA health",
    aliases: [],
    legacyModulePaths: [],
    requiredEnv: ["API_URL", "RPC_URL", "COLLECTOR_VALIDATOR"],
    factory: ({ config }) => new Flop(config.apiUrl, config.rpcUrl, config.collectorValidator),
  },
  {
    id: "iceroot-testnet",
    family: "hybrid",
    description: "IceRoot public testnet collector",
    aliases: ["testnet/iceroot"],
    legacyModulePaths: ["./availables/testnet/iceroot.ts", "./availables/testnet/iceroot.cjs"],
    requiredEnv: ["API_URL"],
    factory: ({ config }) => new IceRoot(config.apiUrl),
  },
  {
    id: "hashkinetics-testnet",
    family: "hybrid",
    description: "HashKinetics post-quantum BFT testnet",
    aliases: ["hashkinetics", "testnet/hashkinetics"],
    legacyModulePaths: ["./availables/testnet/hashkinetics.ts"],
    requiredEnv: ["RPC_URL"],
    optionalEnv: ["API_URL", "VALIDATOR"],
    factory: createFactory(Hashkinetics),
  },
  {
    id: "tendermint",
    family: "cosmos",
    description: "Legacy Tendermint/Cosmos API collector",
    aliases: ["cosmos", "cometbft"],
    legacyModulePaths: ["./availables/tendermint.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(Tendermint),
  },
  {
    id: "tendermint-v1",
    family: "cosmos",
    description: "Cosmos v1 API collector",
    aliases: ["cosmos-v1"],
    legacyModulePaths: ["./availables/tendermint-v1.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(TendermintV1),
  },
  {
    id: "tendermint-v1beta1",
    family: "cosmos",
    description: "Cosmos v1beta1 API collector",
    aliases: ["cosmos-v1beta1"],
    legacyModulePaths: ["./availables/tendermint-v1beta1.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(TendermintV1beta1),
  },
  {
    id: "terra",
    family: "cosmos",
    description: "Terra v1 collector",
    aliases: ["terra-classic"],
    legacyModulePaths: ["./availables/terra.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(Terra),
  },
  {
    id: "terra-v2",
    family: "cosmos",
    description: "Terra v2 collector",
    aliases: ["terra2"],
    legacyModulePaths: ["./availables/terra-v2.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(TerraV2),
  },
  {
    id: "atomone",
    family: "cosmos",
    description: "AtomOne collector",
    aliases: [],
    legacyModulePaths: ["./availables/atomone.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(AtomOne),
  },
  {
    id: "tendermint-umee",
    family: "cosmos",
    description: "Umee collector",
    aliases: ["umee"],
    legacyModulePaths: ["./availables/tendermint-umee.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(TendermintUmee),
  },
  {
    id: "tendermint-tgrade",
    family: "cosmos",
    description: "Tgrade collector",
    aliases: ["tgrade"],
    legacyModulePaths: ["./availables/tendermint-tgrade.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(TendermintTgrade),
  },
  {
    id: "solana",
    family: "solana",
    description: "Solana mainnet collector",
    aliases: ["solana-mainnet"],
    legacyModulePaths: ["./availables/solana.ts"],
    requiredEnv: ["RPC_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "FIREBAM_METRICS_URL", "ADDRESS", "VOTE", "IDENTITY"],
    factory: createSolanaFactory(Solana),
  },
  {
    id: "solana-testnet",
    family: "solana",
    description: "Solana testnet collector",
    aliases: ["testnet/solana", "solana-test"],
    legacyModulePaths: ["./availables/testnet/solana.ts"],
    requiredEnv: ["RPC_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "FIREBAM_METRICS_URL", "ADDRESS", "VOTE", "IDENTITY"],
    factory: createSolanaFactory(SolanaTestnet),
  },
  {
    id: "spherenet-testnet",
    family: "solana",
    description: "SphereNet permissioned testnet validator collector",
    aliases: ["spherenet", "testnet/spherenet"],
    legacyModulePaths: ["./availables/testnet/spherenet.ts"],
    requiredEnv: ["RPC_URL", "COLLECTOR_ADDRESSES"],
    optionalEnv: [
      "EXISTING_METRICS_URL",
      "COLLECTOR_VALIDATOR",
      "IDENTITY",
      "GENESIS_HASH",
      "SHRED_VERSION",
    ],
    factory: createSphereNetFactory(),
  },
  {
    id: "monad",
    family: "evm",
    description: "Monad collector",
    aliases: [],
    legacyModulePaths: ["./availables/monad.ts"],
    requiredEnv: ["EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: [
      "MONAD_VALIDATOR_ID",
      "VALIDATOR_ID",
      "EXISTING_METRICS_URL",
      "DECIMAL_PLACES",
      "MONAD_BALANCE_CACHE_TTL_MS",
      "MONAD_CONTRACT_CACHE_TTL_MS",
      "MONAD_VALIDATOR_SET_CACHE_TTL_MS",
      "MONAD_CACHE_BLOCK_ON_COLD_START",
    ],
    factory: createFactory(Monad),
  },
  {
    id: "monad-testnet",
    family: "evm",
    description: "Monad testnet collector",
    aliases: ["testnet/monad"],
    legacyModulePaths: ["./availables/testnet/monad.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(MonadTestnet),
  },
  {
    id: "pharos",
    family: "evm",
    description: "Pharos mainnet validator owner unclaimed rewards and commission rate",
    aliases: ["pharos-mainnet"],
    legacyModulePaths: ["./availables/pharos.ts"],
    requiredEnv: ["EVM_API_URL", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL"],
    factory: createPharosFactory(),
  },
  {
    id: "berachain",
    family: "hybrid",
    description: "Berachain collector",
    aliases: [],
    legacyModulePaths: ["./availables/berachain.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["RPC_URL", "ALCHEMY_API_KEY", "EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(Berachain),
  },
  {
    id: "mitosis",
    family: "hybrid",
    description: "Mitosis collector",
    aliases: [],
    legacyModulePaths: ["./availables/mitosis.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["RPC_URL", "EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(Mitosis),
  },
  {
    id: "mitosis-testnet",
    family: "hybrid",
    description: "Mitosis testnet collector",
    aliases: ["testnet/mitosis"],
    legacyModulePaths: ["./availables/testnet/mitosis.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(MitosisTestnet),
  },
  {
    id: "story-testnet",
    family: "evm",
    description: "Story testnet collector",
    aliases: ["testnet/story"],
    legacyModulePaths: ["./availables/testnet/story.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(StoryTestnet),
  },
  {
    id: "ritual-testnet",
    family: "hybrid",
    description: "Ritual testnet collector",
    aliases: ["testnet/ritual", "ritual"],
    legacyModulePaths: ["./availables/testnet/ritual.ts"],
    requiredEnv: ["API_URL", "EVM_API_URL", "COLLECTOR_ADDRESSES"],
    optionalEnv: [
      "VALIDATOR",
      "RITUAL_CL_RPC_URL",
      "RPC_URL",
      "EXISTING_METRICS_URL",
      "DECIMAL_PLACES",
      "RITUAL_RPC_TIMEOUT_MS",
      "RITUAL_CACHE_MS",
    ],
    factory: createFactory(RitualTestnet),
  },
  {
    id: "gnoland",
    family: "cosmos",
    description: "Gno.land mainnet RPC collector",
    aliases: ["gnoland-mainnet"],
    legacyModulePaths: ["./availables/gnoland.ts"],
    requiredEnv: ["RPC_URL", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "API_URL", "COLLECTOR_ADDRESSES"],
    factory: createFactory(Gnoland),
  },
  {
    id: "gnoland-testnet",
    family: "cosmos",
    description: "Gno.land testnet RPC collector",
    aliases: ["testnet/gnoland", "gno-testnet"],
    legacyModulePaths: ["./availables/testnet/gnoland.ts"],
    requiredEnv: ["RPC_URL", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "API_URL", "COLLECTOR_ADDRESSES"],
    factory: createFactory(Gnoland),
  },
  {
    id: "initia-testnet",
    family: "cosmos",
    description: "Initia testnet collector",
    aliases: ["testnet/initia", "initia"],
    legacyModulePaths: ["./availables/testnet/initia.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL"],
    factory: createFactory(InitiaTestnet),
  },
  {
    id: "mersennet-testnet",
    family: "evm",
    description: "Mersennet public testnet collector",
    aliases: ["testnet/mersennet"],
    legacyModulePaths: ["./availables/testnet/mersennet.ts", "./availables/testnet/mersennet.cjs"],
    requiredEnv: ["API_URL"],
    factory: ({ config }) => new Mersennet(config.apiUrl),
  },
  {
    id: "push-testnet",
    family: "cosmos",
    description: "Push Chain Donut testnet Cosmos v1 collector",
    aliases: ["push", "testnet/push"],
    legacyModulePaths: ["./availables/testnet/push.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES", "RPC_URL", "PUSH_REFERENCE_RPC_URL"],
    factory: ({ config }) =>
      new PushTestnet(
        config.existingMetricsUrl,
        config.apiUrl,
        config.rpcUrl,
        config.collectorAddresses,
        config.collectorValidator,
        config.env.PUSH_REFERENCE_RPC_URL,
      ),
  },
  {
    id: "canopy",
    family: "hybrid",
    description: "Canopy mainnet collector",
    aliases: ["canopy-mainnet"],
    legacyModulePaths: ["./availables/canopy.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(Canopy),
  },
  {
    id: "canopy-testnet",
    family: "hybrid",
    description: "Canopy testnet collector",
    aliases: ["testnet/canopy"],
    legacyModulePaths: ["./availables/testnet/canopy.ts"],
    requiredEnv: ["API_URL", "COLLECTOR_ADDRESSES", "COLLECTOR_VALIDATOR"],
    optionalEnv: ["EXISTING_METRICS_URL", "DECIMAL_PLACES"],
    factory: createFactory(Canopy),
  },
];

export function listChainProfiles(): ChainProfile[] {
  return [...CHAIN_PROFILES];
}

export function findChainProfileByLegacyModulePath(modulePath: string): ChainProfile | undefined {
  const normalized = normalizeChainToken(modulePath);

  return CHAIN_PROFILES.find((profile) =>
    profile.legacyModulePaths.some((entry) => normalizeChainToken(entry) === normalized),
  );
}

export function resolveChainProfile(input: string): ChainProfile {
  const normalized = normalizeChainToken(input);

  const directMatch = CHAIN_PROFILES.find((profile) => {
    if (normalizeChainToken(profile.id) === normalized) {
      return true;
    }

    return profile.aliases.some((alias) => normalizeChainToken(alias) === normalized);
  });

  if (directMatch) {
    return directMatch;
  }

  const legacyMatch = findChainProfileByLegacyModulePath(input);
  if (legacyMatch) {
    return legacyMatch;
  }

  const supported = CHAIN_PROFILES.map((profile) => profile.id).join(", ");
  throw new Error(`Unsupported chain "${input}". Supported CHAIN values: ${supported}`);
}

export function createCollector(context: CollectorContext) {
  if (context.config.chainId === CUSTOM_BLOCKCHAIN_CHAIN_ID) {
    return createLegacyCustomCollector(context);
  }

  return resolveChainProfile(context.config.chainId).factory(context);
}
