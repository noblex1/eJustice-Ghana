import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DemoDB } from "./seed";

/**
 * Serverless safety: a Vercel lambda exposes a read-only app directory, so
 * the demo store's first write (`mkdirSync`/`writeFileSync`) throws. This
 * is exactly what 500'd every store-backed page on the production deploy
 * (surfaced in the browser as "Minified React error #441"). The store must
 * degrade to in-memory mode instead of crashing the render.
 */

const fsMocks = vi.hoisted(() => ({
  readFileSync: vi.fn(),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("fs", () => ({ default: fsMocks }));

describe("demo store on a read-only filesystem", () => {
  beforeEach(() => {
    vi.resetModules(); // fresh store instance per test
    fsMocks.readFileSync.mockReset();
    fsMocks.mkdirSync.mockReset();
    fsMocks.writeFileSync.mockReset();
  });

  it("serves the seed and never throws — and mutations survive within the instance", async () => {
    fsMocks.readFileSync.mockImplementation(() => {
      const err = new Error("no such file") as NodeJS.ErrnoException;
      err.code = "ENOENT";
      throw err;
    });
    fsMocks.mkdirSync.mockImplementation(() => {
      const err = new Error("read-only file system") as NodeJS.ErrnoException;
      err.code = "EROFS";
      throw err;
    });
    fsMocks.writeFileSync.mockImplementation(() => {
      const err = new Error("read-only file system") as NodeJS.ErrnoException;
      err.code = "EROFS";
      throw err;
    });

    const store: typeof import("./store") = await import("./store");

    // Reads work and return seeded demo data.
    const db = store.getDB() as DemoDB;
    expect(db.profiles.length).toBeGreaterThan(0);
    expect(db.courts.length).toBeGreaterThan(0);

    // Mutations do not throw and persist in memory within the instance.
    store.withDB((inner) => {
      inner.profiles[0]!.fullName = "Renamed (memory mode)";
      return inner.profiles.length;
    });
    const after = store.getDB() as DemoDB;
    expect(after.profiles[0]!.fullName).toBe("Renamed (memory mode)");

    // The store attempted disk persistence exactly once (mkdirSync throws
    // EROFS on a read-only FS before writeFileSync is ever reached) and
    // then degraded to memory mode.
    expect(fsMocks.mkdirSync).toHaveBeenCalledTimes(1);
    expect(fsMocks.writeFileSync).not.toHaveBeenCalled();
  });

  it("loads the persisted file when the filesystem is writable", async () => {
    const persisted = await import("./seed").then(({ buildSeed }) => buildSeed());
    fsMocks.readFileSync.mockReturnValue(JSON.stringify(persisted));
    fsMocks.writeFileSync.mockReturnValue(undefined);
    fsMocks.mkdirSync.mockReturnValue(undefined);

    const store: typeof import("./store") = await import("./store");
    const db = store.getDB() as DemoDB;
    expect(db.profiles.length).toBe(persisted.profiles.length);
    // No persistence fallback was needed.
    expect(db.profiles[0]!.fullName).toBe(persisted.profiles[0]!.fullName);
  });
});
