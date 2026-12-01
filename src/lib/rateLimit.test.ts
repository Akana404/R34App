import { expect, it } from "vitest";
import { RateLimited, shouldRetry } from "@/lib/rateLimit";

it("retries a failure once, but never a 429", () => {
  expect(shouldRetry(0, new Error("offline"))).toBe(true);
  expect(shouldRetry(1, new Error("offline"))).toBe(false);
  expect(shouldRetry(0, new RateLimited())).toBe(false);
});
