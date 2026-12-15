import TargetAbstract from "../../target.abstract";

const genesis = "355df584875be7a1f2d5c581afc3e6cb161e70fc9ea114922336139c16a9f454";
const network = { network_identifier: { blockchain: "iceroot", network: "testnet" } };

interface RelayStatus {
  genesis_block_identifier?: { hash?: string };
  current_block_identifier?: { index?: number };
  sync_status?: { synced?: boolean; target_index?: number };
  metadata?: { chain_id?: number; finalized_height?: number };
}

export default class IceRoot extends TargetAbstract {
  public constructor(apiUrl: string) {
    super("", apiUrl, "", "", "");
  }

  public async makeMetrics(): Promise<string> {
    const gauges: Record<string, number> = { rpc_up: 0 };
    try {
      const status: RelayStatus = await this.postFresh(
        new URL("/api/network/status", this.apiUrl).href,
        network,
        (response) => response.data,
        3500,
      );
      if (
        status?.metadata?.chain_id === 17668 &&
        status.genesis_block_identifier?.hash === genesis
      ) {
        gauges.rpc_up = 1;
        gauges.height = status.current_block_identifier?.index;
        gauges.target_height = status.sync_status?.target_index;
        gauges.finalized_height = status.metadata.finalized_height;
        if (typeof status.sync_status?.synced === "boolean")
          gauges.synced = Number(status.sync_status.synced);
      }
    } catch {
      // No stale heights when the relay cannot be reached.
    }
    return Object.entries(gauges)
      .filter(([, value]) => Number.isSafeInteger(value) && value >= 0)
      .map(
        ([name, value]) => `# TYPE iceroot_relay_${name} gauge\niceroot_relay_${name} ${value}\n`,
      )
      .join("");
  }
}
