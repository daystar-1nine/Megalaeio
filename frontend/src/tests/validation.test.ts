import { describe, expect, it } from "vitest";
import { registrationSchema, signupSchema } from "@/lib/validation";
import { formatMoneyMinor, formatTeamPolicy } from "@/lib/format";

describe("validation and format helpers", () => {
  it("rejects invalid email and short phone on registration", () => {
    const res = registrationSchema.safeParse({
      event_id: "ev-1",
      participant_name: "Ananya Rao",
      participant_email: "bad-email",
      participant_phone: "123",
      college: "SJ",
      academic_year: "TE",
      branch: "CS",
      team_members: [],
    });
    expect(res.success).toBe(false);
  });

  it("rejects password shorter than 8 characters on signup", () => {
    const res = signupSchema.safeParse({
      full_name: "Test User",
      email: "user@example.com",
      password: "short",
    });
    expect(res.success).toBe(false);
  });

  it("formats null fee and unconfirmed team policy honestly as TBA", () => {
    expect(formatMoneyMinor(null)).toBe("Details to be announced");
    expect(formatMoneyMinor(25000, "INR")).toContain("250");
    expect(formatTeamPolicy("unconfirmed", null, null)).toBe("Details to be announced");
    expect(formatTeamPolicy("team", 2, 4)).toBe("Team of 2–4");
  });
});
