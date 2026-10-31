import { describe, it, expect } from "vitest";
import { fmtAmount, fmtDate, fmtDateTime, fmtFileSize } from "@/lib/format";

describe("plain-language formatting", () => {
  it("writes dates in full", () => {
    expect(fmtDate("2026-03-16T08:06:00Z")).toMatch(/16 March 2026/);
  });

  it("writes date and time together", () => {
    expect(fmtDateTime("2026-03-16T08:06:00Z")).toMatch(/16 March 2026 at/);
  });

  it("formats cedi amounts", () => {
    expect(fmtAmount(18500)).toMatch(/18,500/);
  });

  it("formats file sizes", () => {
    expect(fmtFileSize(512)).toBe("512 B");
    expect(fmtFileSize(2048)).toBe("2 KB");
    expect(fmtFileSize(3 * 1024 * 1024)).toMatch(/3\.0 MB/);
  });
});
