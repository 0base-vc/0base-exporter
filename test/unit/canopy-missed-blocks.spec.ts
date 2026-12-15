import axios from "axios";
import { register } from "prom-client";
import Canopy from "../../src/availables/canopy";

jest.mock("axios");

const VALIDATOR = "525640daea1562f9506b166c286ca3252deaa58e";
const api = "http://canopy.example:50002";

class TestCanopy extends Canopy {
  public run(validator: string) {
    return this.updateMissedBlocks(validator);
  }
  public dump() {
    return this.registry.metrics();
  }
}

function make() {
  return new TestCanopy("", api, api, VALIDATOR, VALIDATOR);
}

describe("canopy missed blocks", () => {
  const mockedAxios = jest.mocked(axios);
  beforeEach(() => {
    register.clear();
    mockedAxios.post.mockReset();
  });

  it("exports the validator's non-signer counter", async () => {
    mockedAxios.post.mockResolvedValue({
      data: [
        { address: "13740159aaaa", counter: 4 },
        { address: VALIDATOR, counter: 7 },
      ],
    });
    const c = make();
    await c.run(VALIDATOR);
    expect(mockedAxios.post).toHaveBeenCalledWith(`${api}/v1/query/non-signers`, {});
    expect(await c.dump()).toContain(`canopy_validator_missed_blocks{validator="${VALIDATOR}"} 7`);
  });

  it("exports 0 when the validator is not in the non-signers list", async () => {
    mockedAxios.post.mockResolvedValue({ data: [{ address: "13740159aaaa", counter: 4 }] });
    const c = make();
    await c.run(VALIDATOR);
    expect(await c.dump()).toContain(`canopy_validator_missed_blocks{validator="${VALIDATOR}"} 0`);
  });

  it("keeps the last value when the request fails", async () => {
    const c = make();
    mockedAxios.post.mockResolvedValueOnce({ data: [{ address: VALIDATOR, counter: 3 }] });
    await c.run(VALIDATOR);
    mockedAxios.post.mockRejectedValueOnce(new Error("timeout"));
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    await c.run(VALIDATOR);
    expect(await c.dump()).toContain(`canopy_validator_missed_blocks{validator="${VALIDATOR}"} 3`);
  });
});
