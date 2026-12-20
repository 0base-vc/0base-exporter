import type { ApiPromise } from "@polkadot/api";
import { toDecimal } from "../../core/decimal";
import TargetAbstract from "../../target.abstract";

const genesis = "0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800";
type Presence = { isSome: boolean };
type Gauges = Record<string, number>;

export default class Flop extends TargetAbstract {
  private api?: Promise<ApiPromise>;

  public constructor(apiUrl: string, rpcUrl: string, validator: string) {
    super("", apiUrl, rpcUrl, "", validator);
  }

  private rpc(method: string, params: unknown[] = []) {
    return this.postFresh(
      this.rpcUrl,
      { method, params },
      ({ data }) => {
        if (data?.error || data?.id !== 1 || data.result === undefined)
          throw Error("Invalid FLOP RPC response");
        return data.result;
      },
      2500,
    );
  }

  private async connect() {
    // Load the optional SDK only for FLOP. Decode storage with the runtime metadata.
    const { ApiPromise, HttpProvider } = await import("@polkadot/api");
    const provider = new HttpProvider(this.rpcUrl);
    provider.send = (method, params) => this.rpc(method, params);
    return ApiPromise.create({ provider, noInitWarn: true, throwOnConnect: true });
  }

  public async stop() {
    const api = this.api;
    this.api = undefined;
    await (await api)?.disconnect();
  }

  private async validatorState(hash: string): Promise<Gauges> {
    this.api ??= this.connect();
    const { query } = await (await this.api).at(hash);
    const v = query.validators,
      s = query.session;
    const [active, queue, current, next, index, registered, jailed, stake, keys] =
      (await Promise.all([
        v.activeValidators(),
        v.validatorQueue(),
        s.validators(),
        s.queuedKeys(),
        s.currentIndex(),
        v.validators(this.validator),
        v.jailed(this.validator),
        v.sponsoredStakeByValidator(this.validator),
        s.nextKeys(this.validator),
      ])) as unknown as [
        unknown[],
        unknown[],
        unknown[],
        [unknown, unknown][],
        unknown,
        Presence,
        Presence,
        unknown,
        Presence,
      ];
    const contains = (list: unknown[]) => Number(list.some((id) => String(id) === this.validator));
    return {
      validator_active: contains(active),
      validator_queued: contains(queue),
      validator_in_session: contains(current),
      validator_next_session: contains(next.map(([id]) => id)),
      validator_registered: Number(registered.isSome),
      validator_jailed: Number(jailed.isSome),
      validator_keys: Number(keys.isSome),
      sponsored_stake: toDecimal(stake.toString(), 18),
      active_validators: active.length,
      queued_validators: queue.length,
      session_validators: current.length,
      session: Number(index.toString()),
    };
  }

  private async node(g: Gauges) {
    try {
      if ((await this.rpc("chain_getBlockHash", [0])) !== genesis) return;
      const [health, best, hash] = await Promise.all([
        this.rpc("system_health"),
        this.rpc("chain_getHeader"),
        this.rpc("chain_getFinalizedHead"),
      ]);
      if (!/^0x[0-9a-f]{64}$/i.test(hash)) return;
      const finalized = await this.rpc("chain_getHeader", [hash]);
      if (
        typeof health?.isSyncing !== "boolean" ||
        !Number.isSafeInteger(health.peers) ||
        health.peers < 0 ||
        ![best, finalized].every(
          (h) => /^0x[0-9a-f]+$/i.test(h?.number) && Number.isSafeInteger(Number(h.number)),
        )
      )
        return;
      Object.assign(g, {
        rpc_up: 1,
        height: Number(best.number),
        finalized_height: Number(finalized.number),
        peers: health.peers,
        synced: Number(!health.isSyncing),
      });
      Object.assign(g, await this.validatorState(hash), { validator_state_up: 1 });
    } catch {
      // A failed storage query must not turn into a negative membership result.
      await this.stop().catch((): void => {});
    }
  }

  private async da(g: Gauges) {
    try {
      const data = await this.getFresh(new URL("/health", this.apiUrl).href, (r) => r.data, 2500);
      if (data?.service !== "da-validator" || data.status !== "ok") return;
      g.da_up = 1;
      for (const key of ["blobs_stored", "shards_stored", "storage_bytes"]) {
        if (Number.isSafeInteger(data[key]) && data[key] >= 0) g["da_" + key] = data[key];
      }
    } catch {
      // DA and the node can fail independently.
    }
  }

  public async makeMetrics() {
    const g: Gauges = { rpc_up: 0, validator_state_up: 0, da_up: 0 };
    await Promise.all([this.node(g), this.da(g)]);
    return Object.entries(g)
      .filter(([, v]) => Number.isFinite(v))
      .map(([key, value]) => `# TYPE flop_${key} gauge\nflop_${key} ${value}\n`)
      .join("");
  }
}
