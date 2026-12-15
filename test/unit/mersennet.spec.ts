import { createCollector } from "../../src/core/collector-registry";
import { loadRuntimeConfig } from "../../src/core/config";
import { logger } from "../../src/core/logger";

const api = "http://mersennet.invalid";
const config = loadRuntimeConfig({ CHAIN: "mersennet-testnet", API_URL: api });
const collector = createCollector({ config, logger });
const identity = "0xaa";
const validator = { identity, missedSlots: 3, proposedSlots: 13, benched: true };
const results = [
  "0x1ffff",
  "0x30",
  "0xa",
  { identity: "0xAA" },
  { activeSet: [identity], validators: [validator] },
];
function reply(values: unknown[]) {
  return new Response(
    JSON.stringify(values.map((result, id) => ({ jsonrpc: "2.0", result, id })).reverse()),
  );
}
afterEach(() => jest.restoreAllMocks());

it("resolves the legacy module and requires an RPC endpoint", () => {
  expect(
    loadRuntimeConfig({ BLOCKCHAIN: "./availables/testnet/mersennet.cjs", API_URL: api }).chainId,
  ).toBe(config.chainId);
  expect(() => loadRuntimeConfig({ CHAIN: config.chainId })).toThrow("API_URL");
});

it("resolves unordered batch results and distinguishes a benched but active validator", async () => {
  const fetch = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(reply(results));
  const metrics = await collector.makeMetrics();
  const body = JSON.parse(String(fetch.mock.calls[0][1]?.body));
  expect(body.map((request: { method: string }) => request.method)).toEqual([
    "eth_chainId",
    "eth_blockNumber",
    "net_peerCount",
    "mersennet_nodeIdentity",
    "mersennet_validatorSet",
  ]);
  expect(
    metrics
      .split("\n")
      .filter((line) => line.startsWith("mersennet_"))
      .sort(),
  ).toEqual([
    "mersennet_height 48",
    "mersennet_peers 10",
    "mersennet_rpc_up 1",
    "mersennet_validator_active 1",
    "mersennet_validator_benched 1",
    "mersennet_validator_missed_slots 3",
    "mersennet_validator_proposed_slots 13",
  ]);
});

it("keeps the matching validator's metrics when activeSet is unavailable", async () => {
  const partial = [...results.slice(0, 4), { validators: [validator] }];
  jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(reply(partial));
  const metrics = await collector.makeMetrics();
  expect(metrics).not.toContain("mersennet_validator_active");
  expect(metrics).toContain("mersennet_validator_benched 1");
  expect(metrics).toContain("mersennet_validator_missed_slots 3");
  expect(metrics).toContain("mersennet_validator_proposed_slots 13");
});

it("omits unavailable validator fields and rejects wrong or unavailable RPCs", async () => {
  const fetch = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(reply(results.slice(0, 4)));
  expect(await collector.makeMetrics()).not.toContain("mersennet_validator_");
  fetch.mockResolvedValueOnce(reply(["0x1"])).mockRejectedValueOnce(new Error("timeout"));
  for (let i = 0; i < 2; i++)
    expect(await collector.makeMetrics()).toBe(
      "# TYPE mersennet_rpc_up gauge\nmersennet_rpc_up 0\n",
    );
});

it("can bind the exporter to a selected interface", async () => {
  const Server = (await import("../../src/server")).default;
  const server = new Server({ collector, logger });
  try {
    const { server: listener } = await server.start(0, "127.0.0.1");
    expect(listener.address()).toMatchObject({ address: "127.0.0.1" });
  } finally {
    await server.close();
  }
});
