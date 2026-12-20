import nock from "nock";
import { createCollector } from "../../src/core/collector-registry";
import { loadRuntimeConfig } from "../../src/core/config";
import { logger } from "../../src/core/logger";

const env = {
  CHAIN: "flop-testnet",
  API_URL: "http://da.invalid",
  RPC_URL: "http://flop.invalid",
  VALIDATOR: "alice",
};
const genesis = "0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800";
const activeValidators = jest.fn();
const at = jest.fn();
beforeEach(() => {
  at.mockResolvedValue({
    query: {
      validators: {
        activeValidators,
        validatorQueue: async () => ["alice"],
        validators: async () => ({ isSome: true }),
        jailed: async () => ({ isSome: false }),
        sponsoredStakeByValidator: async () => "1320000000000000000000000",
      },
      session: {
        currentIndex: async () => 623,
        validators: async () => ["bob"],
        queuedKeys: async () => [["bob", {}]],
        nextKeys: async () => ({ isSome: true }),
      },
    },
  });
});
jest.mock("@polkadot/api", () => ({
  HttpProvider: class {},
  ApiPromise: { create: async () => ({ at }) },
}));
const make = () => createCollector({ config: loadRuntimeConfig(env), logger });
function reply(method: string, result: unknown) {
  nock(env.RPC_URL)
    .post("/", (body) => body.method === method)
    .reply(200, { id: 1, jsonrpc: "2.0", result });
}
const hash = "0x" + "a".repeat(64);
function node() {
  reply("chain_getBlockHash", genesis);
  reply("system_health", { peers: 12, isSyncing: false });
  reply("chain_getHeader", { number: "0x12" });
  reply("chain_getFinalizedHead", hash);
  reply("chain_getHeader", { number: "0x10" });
}
afterEach(() => {
  nock.cleanAll();
  jest.clearAllMocks();
});
it("requires all three inputs", () => {
  for (const key of ["VALIDATOR", "API_URL", "RPC_URL"])
    expect(() => loadRuntimeConfig({ ...env, [key]: undefined })).toThrow();
});
it("reads one finalized snapshot and distinguishes waiting from session membership", async () => {
  node();
  activeValidators.mockResolvedValueOnce(["bob"]);
  nock(env.API_URL)
    .get("/health")
    .reply(200, { status: "ok", service: "da-validator", shards_stored: 5 });
  const c = make();
  const m = await c.makeMetrics();
  expect(at).toHaveBeenCalledWith(hash);
  for (const sample of [
    "rpc_up 1",
    "height 18",
    "finalized_height 16",
    "peers 12",
    "synced 1",
    "da_up 1",
    "da_shards_stored 5",
    "validator_active 0",
    "validator_queued 1",
    "validator_in_session 0",
    "validator_next_session 0",
    "validator_jailed 0",
    "sponsored_stake 1320000",
    "session 623",
    "validator_state_up 1",
  ])
    expect(m).toContain("flop_" + sample + "\n");
  reply("chain_getBlockHash", "wrong");
  nock(env.API_URL).get("/health").reply(503);
  const failed = await c.makeMetrics();
  expect(failed).toContain("flop_rpc_up 0");
  expect(failed).not.toMatch(/flop_(height|validator_active|da_shards_stored)/);
});
it("keeps node health when validator storage or DA fails", async () => {
  node();
  activeValidators.mockRejectedValueOnce(Error("missing storage"));
  nock(env.API_URL).get("/health").reply(200, { status: "ok" });
  const m = await make().makeMetrics();
  expect(m).toContain("flop_rpc_up 1");
  expect(m).toContain("flop_da_up 0");
  expect(m).toContain("flop_validator_state_up 0");
  expect(m).not.toContain("flop_validator_active");
});
