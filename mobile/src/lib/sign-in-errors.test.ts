import { describe, expect, it } from "vitest";

import { googleErrorMessage, signInErrorMessage } from "./sign-in-errors";

describe("signInErrorMessage", () => {
  it("names the problem when the server does", () => {
    expect(signInErrorMessage("InvalidSecret", "signIn")).toMatch(/don't match/);
    expect(signInErrorMessage("Account already exists", "signUp")).toMatch(/Sign in instead/);
    expect(signInErrorMessage("TypeError: Network request failed", "signIn")).toMatch(/connection/);
  });

  it("still says what to do when the server hides the reason", () => {
    expect(signInErrorMessage("Server Error", "signIn")).toBe("That didn't work. Check your email and password, then try again.");
    expect(signInErrorMessage(null, "signIn")).toMatch(/Check your email and password/);
    expect(signInErrorMessage("Server Error", "signUp")).toMatch(/sign in instead/);
  });

  it("never ends without a next step", () => {
    for (const flow of ["signIn", "signUp"] as const) {
      for (const message of [null, "", "Server Error", "InvalidAccountId", "fetch failed"]) {
        expect(signInErrorMessage(message, flow)).toMatch(/(try again|instead)\.$/i);
      }
    }
  });
});

describe("googleErrorMessage", () => {
  it("does not mention a password", () => {
    expect(googleErrorMessage("Server Error")).toBe("Google sign-in didn't finish. Try again.");
    expect(googleErrorMessage("Network request failed")).toMatch(/connection/);
  });
});
