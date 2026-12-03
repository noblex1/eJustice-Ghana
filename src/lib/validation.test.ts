import { describe, expect, it } from "vitest";

import { signUpSchema } from "./validation";

/**
 * Public sign-up regression: the form only renders a region field for
 * legal practitioners. The schema used to require `region` for every
 * role, so a "member of the public" sign-up always failed on a field
 * that was not on screen — the UI could only say "Check the highlighted
 * fields." with nothing highlighted.
 */

const baseParty = {
  fullName: "Ama Mensah",
  email: "ama@example.com",
  phone: "024 400 0111",
  password: "demo1234",
  role: "party" as const,
  ghanaBarNumber: "",
  practice: "",
  region: "",
  town: "",
  areas: [] as string[],
  calledYear: undefined,
  photoUrl: "",
};

const baseLawyer = {
  ...baseParty,
  role: "lawyer" as const,
  ghanaBarNumber: "BAR/2011/0427",
  practice: "Abafo & Partners",
  region: "Greater Accra",
  town: "Accra",
  areas: ["Litigation"],
  calledYear: 2011,
};

describe("signUpSchema", () => {
  it("accepts a case-party sign-up without a region", () => {
    const result = signUpSchema.safeParse(baseParty);
    expect(result.success).toBe(true);
  });

  it("still accepts a complete legal-practitioner sign-up", () => {
    const result = signUpSchema.safeParse(baseLawyer);
    expect(result.success).toBe(true);
  });

  it("requires the practitioner professional fields, including region", () => {
    const result = signUpSchema.safeParse({
      ...baseLawyer,
      ghanaBarNumber: "",
      practice: "",
      region: "",
      town: "",
      areas: [],
    });
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(
      expect.arrayContaining(["ghanaBarNumber", "practice", "region", "town", "areas"]),
    );
  });

  it("rejects a party sign-up with an invalid phone number", () => {
    const result = signUpSchema.safeParse({ ...baseParty, phone: "abc" });
    expect(result.success).toBe(false);
  });
});
