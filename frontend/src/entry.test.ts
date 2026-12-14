import { describe, expect, it } from "vitest";
import { canonicalEntry } from "./entry";

describe("public entry", () => {
  it("upgrades the public HTTP entry while retaining route and query", () => {
    expect(
      canonicalEntry("http://studio.example.com/?from=wechat#register"),
    ).toBe("https://studio.example.com/?from=wechat#register");
  });
  it("leaves HTTPS and local development alone", () => {
    expect(canonicalEntry("https://studio.example.com/")).toBeNull();
    expect(canonicalEntry("http://localhost:5173/")).toBeNull();
    expect(canonicalEntry("http://127.0.0.1:18080/")).toBeNull();
    expect(canonicalEntry("http://studio.example.com.evil.test/")).toBeNull();
  });
});
