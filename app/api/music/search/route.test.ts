import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (run: unknown) => run }));

const get = async (params: string) => {
  const { GET } = await import("./route");
  const response = await GET(new NextRequest(`http://localhost/api/music/search?${params}`));
  return { status: response.status, body: await response.json() };
};

const jamendo = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", jamendo);
  vi.stubEnv("JAMENDO_CLIENT_ID", "test");
  jamendo.mockReset().mockImplementation(async () => Response.json({ headers: { code: 0 }, results: [] }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("music search route", () => {
  it("says so without a client ID, and does not call Jamendo", async () => {
    vi.stubEnv("JAMENDO_CLIENT_ID", "");
    expect(await get("q=piano")).toEqual({ status: 503, body: { error: "missingKey" } });
    expect(jamendo).not.toHaveBeenCalled();
  });

  it("refuses bad words and unknown stations", async () => {
    for (const params of ["", "q=a", `q=${"a".repeat(101)}`, "station=jazz"]) {
      expect(await get(params)).toEqual({ status: 400, body: { error: "badQuery" } });
    }
    expect(jamendo).not.toHaveBeenCalled();
  });

  it("allows 15 requests per address, stations included", async () => {
    for (let i = 0; i < 15; i++) expect((await get(i % 2 ? "station=rain" : "q=piano")).status).toBe(200);
    expect(await get("q=piano")).toEqual({ status: 429, body: { error: "tooMany" } });
    expect(jamendo).toHaveBeenCalledTimes(15);
  });

  it("reports a used-up quota and a lost connection", async () => {
    jamendo.mockResolvedValueOnce(Response.json({ headers: { code: 6 } }));
    expect((await get("q=piano")).body).toEqual({ error: "quota" });
    jamendo.mockRejectedValueOnce(new Error("offline"));
    expect((await get("q=piano")).body).toEqual({ error: "unavailable" });
  });
});
