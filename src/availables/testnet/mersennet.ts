import TargetAbstract from "../../target.abstract";

const methods = [
  "eth_chainId",
  "eth_blockNumber",
  "net_peerCount",
  "mersennet_nodeIdentity",
  "mersennet_validatorSet",
];
const batch = methods.map((method, id) => ({ jsonrpc: "2.0", id, method, params: [] as const }));

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

export default class Mersennet extends TargetAbstract {
  public constructor(apiUrl: string) {
    super("", apiUrl, "", "", "");
  }

  public async makeMetrics(): Promise<string> {
    const gauges: Record<string, number> = { rpc_up: 0 };
    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw Error("RPC unavailable");
      const rows: unknown = await response.json();
      if (!Array.isArray(rows)) throw Error("Expected JSON-RPC batch");
      const replies = new Map(rows.map((row) => [record(row).id, record(row).result]));
      if (replies.get(0) !== "0x1ffff") throw Error("Unexpected chain");
      gauges.rpc_up = 1;
      for (const [id, name] of [
        [1, "height"],
        [2, "peers"],
      ] as const) {
        const value = replies.get(id);
        if (
          typeof value === "string" &&
          /^0x[0-9a-f]+$/i.test(value) &&
          Number.isSafeInteger(Number(value))
        )
          gauges[name] = Number(value);
      }
      const identity = record(replies.get(3)).identity;
      const { activeSet, validators } = record(replies.get(4));
      if (
        typeof identity === "string" &&
        identity &&
        Array.isArray(activeSet) &&
        activeSet.every((address) => typeof address === "string")
      ) {
        const matches = (address: unknown) =>
          typeof address === "string" && address.toLowerCase() === identity.toLowerCase();
        gauges.validator_active = Number(activeSet.some(matches));
        const validator = Array.isArray(validators)
          ? record(validators.find((row) => matches(record(row).identity)))
          : {};
        for (const [field, name] of [
          ["missedSlots", "validator_missed_slots"],
          ["proposedSlots", "validator_proposed_slots"],
        ]) {
          const value = validator[field];
          if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
            gauges[name] = value;
        }
        if (typeof validator.benched === "boolean")
          gauges.validator_benched = Number(validator.benched);
      }
    } catch {
      // Missing RPC results must not carry forward a previous scrape.
    }
    return Object.entries(gauges)
      .map(([name, value]) => `# TYPE mersennet_${name} gauge\nmersennet_${name} ${value}\n`)
      .join("");
  }
}
