import nock from "nock";
import { createCollector } from "../../src/core/collector-registry";
import { loadRuntimeConfig } from "../../src/core/config";
import { logger } from "../../src/core/logger";

const api = "http://iceroot.invalid";
const config = loadRuntimeConfig({ CHAIN: "iceroot-testnet", API_URL: api });
const collector = createCollector({ config, logger });
const network = { network_identifier: { blockchain: "iceroot", network: "testnet" } };
const genesis = "355df584875be7a1f2d5c581afc3e6cb161e70fc9ea114922336139c16a9f454";

afterEach(() => nock.cleanAll());

it("loads the deployed module alias and requires a node API", () => {
  expect(
    loadRuntimeConfig({ BLOCKCHAIN: "./availables/testnet/iceroot.cjs", API_URL: api }).chainId,
  ).toBe(config.chainId);
  expect(() => loadRuntimeConfig({ CHAIN: config.chainId })).toThrow("API_URL");
});

it("exports fresh status and drops previous heights on a failed scrape", async () => {
  nock(api)
    .post("/api/network/status", network)
    .reply(200, {
      genesis_block_identifier: { hash: genesis },
      current_block_identifier: { index: 30 },
      sync_status: { synced: false, target_index: 32 },
      metadata: { chain_id: 17668, finalized_height: 22 },
    });
  const metrics = await collector.makeMetrics();
  expect(
    metrics
      .split("\n")
      .filter((line) => line.startsWith("iceroot_"))
      .sort(),
  ).toEqual([
    "iceroot_relay_finalized_height 22",
    "iceroot_relay_height 30",
    "iceroot_relay_rpc_up 1",
    "iceroot_relay_synced 0",
    "iceroot_relay_target_height 32",
  ]);
  nock(api).post("/api/network/status", network).reply(503);
  expect(await collector.makeMetrics()).toBe(
    "# TYPE iceroot_relay_rpc_up gauge\niceroot_relay_rpc_up 0\n",
  );
});

it("rejects a different genesis on the same chain ID", async () => {
  nock(api)
    .post("/api/network/status", network)
    .reply(200, {
      genesis_block_identifier: { hash: "other" },
      metadata: { chain_id: 17668 },
    });
  expect(await collector.makeMetrics()).toBe(
    "# TYPE iceroot_relay_rpc_up gauge\niceroot_relay_rpc_up 0\n",
  );
});
