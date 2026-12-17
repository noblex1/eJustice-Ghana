import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { sendWelcomeEmail } from "./email";

describe("sendWelcomeEmail", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("links the sign-in button to the live deployment, never a relative path", async () => {
    vi.stubEnv("BREVO_API_KEY", "test-key");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "e-justice-ghana.vercel.app");
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 201 }));

    await sendWelcomeEmail({
      to: "new.user@example.com",
      fullName: "New User",
      role: "party",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]!.body)) as {
      htmlContent: string;
    };
    expect(body.htmlContent).toContain(
      'href="https://e-justice-ghana.vercel.app/signin"',
    );
    expect(body.htmlContent).not.toContain('href="/signin"');
    expect(body.htmlContent).not.toContain("localhost");
  });
});
