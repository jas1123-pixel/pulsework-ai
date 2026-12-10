import { test } from "node:test";
import assert from "node:assert/strict";

test("production cookies default to SameSite=None and Secure", async () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalSameSite = process.env.COOKIE_SAMESITE;
  process.env.NODE_ENV = "production";
  delete process.env.COOKIE_SAMESITE;

  try {
    const { authCookieOptions, csrfCookieOptions } = await import(
      "../services/authCookies.js?production-cookie-default-test"
    );

    assert.equal(authCookieOptions.sameSite, "none");
    assert.equal(authCookieOptions.secure, true);
    assert.equal(authCookieOptions.httpOnly, true);
    assert.equal(csrfCookieOptions.sameSite, "none");
    assert.equal(csrfCookieOptions.secure, true);
    assert.equal(csrfCookieOptions.httpOnly, false);
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalSameSite === undefined) delete process.env.COOKIE_SAMESITE;
    else process.env.COOKIE_SAMESITE = originalSameSite;
  }
});
