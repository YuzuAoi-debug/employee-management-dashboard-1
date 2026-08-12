import { filterShiftProtocols, shiftProtocols } from "@/lib/shift-protocols";
import { describe, expect, it } from "vitest";

describe("shift protocol helpers", () => {
  it("finds a protocol by operational audience and status", () => {
    const rows = filterShiftProtocols(shiftProtocols, "customer", "Active");

    expect(rows.map((row) => row.code)).toEqual(["FLEX", "COV"]);
  });
});
