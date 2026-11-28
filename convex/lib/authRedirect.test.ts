import { describe, expect, test } from "vitest";
import { resolveAuthRedirect } from "./authRedirect";

const SITE = "https://kimchankwon.github.io/pet-village";

describe("resolveAuthRedirect", () => {
  test("relative paths resolve against SITE_URL like the web sign-in expects", () => {
    expect(resolveAuthRedirect("/", SITE)).toBe(`${SITE}/`);
  });

  test("the mobile app scheme and Expo dev URLs are allowed", () => {
    expect(resolveAuthRedirect("petvillage://", SITE)).toBe("petvillage://");
    expect(resolveAuthRedirect("petvillage://auth?x=1", SITE)).toBe("petvillage://auth?x=1");
    expect(resolveAuthRedirect("exp://192.168.1.20:8081/--/", SITE)).toBe("exp://192.168.1.20:8081/--/");
    expect(resolveAuthRedirect("http://localhost:8081/", SITE)).toBe("http://localhost:8081/");
  });

  test("anything else is refused, including look-alike hosts", () => {
    expect(() => resolveAuthRedirect("//evil.example", SITE)).toThrow();
    expect(() => resolveAuthRedirect("https://evil.example", SITE)).toThrow();
    expect(() => resolveAuthRedirect(`${SITE}.evil.example`, SITE)).toThrow();
    expect(() => resolveAuthRedirect("exp://8.8.8.8:8081", SITE)).toThrow();
  });
});
