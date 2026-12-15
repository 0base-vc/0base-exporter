import { register } from "prom-client";
import Solana from "../../src/availables/testnet/solana";

afterEach(() => register.clear());

it("exports current gossip versions only for configured identities", async () => {
  const collector = new Solana(
    "",
    "",
    "https://rpc.example",
    "vote-1,vote-2",
    "identity-1,identity-2",
  ) as unknown as {
    postFresh: jest.Mock;
    updateValidatorReleaseVersions(): Promise<void>;
    registry: { metrics(): Promise<string> };
  };
  let nodes = [
    { pubkey: "identity-1", version: "4.5.0-rc.1" },
    { pubkey: "identity-2", version: "4.5.0" },
    { pubkey: "other-identity", version: "4.5.1" },
  ] as { pubkey: string; version: string | null }[];
  collector.postFresh = jest.fn(async (_url, _request, transform) =>
    transform({ data: { result: nodes } }),
  );

  await collector.updateValidatorReleaseVersions();

  expect(collector.postFresh).toHaveBeenCalledTimes(1);
  expect(collector.postFresh).toHaveBeenCalledWith(
    "https://rpc.example",
    { method: "getClusterNodes" },
    expect.any(Function),
    expect.any(Number),
  );
  const original = await collector.registry.metrics();
  expect(original).toContain(
    'solana_validator_release_version{identity="identity-1",release_version="4.5.0-rc.1"} 1',
  );
  expect(original).toContain(
    'solana_validator_release_version{identity="identity-2",release_version="4.5.0"} 1',
  );
  expect(original).not.toContain("other-identity");

  nodes = [
    { pubkey: "identity-1", version: "4.5.1" },
    { pubkey: "identity-2", version: null },
  ];
  await collector.updateValidatorReleaseVersions();

  const updated = await collector.registry.metrics();
  expect(updated).toContain(
    'solana_validator_release_version{identity="identity-1",release_version="4.5.1"} 1',
  );
  expect(updated).not.toContain("4.5.0");
  expect(updated).not.toContain("identity-2");
});
