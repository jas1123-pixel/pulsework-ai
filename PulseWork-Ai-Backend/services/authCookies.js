const sameSite = process.env.COOKIE_SAMESITE
  || (process.env.NODE_ENV === "production" ? "none" : "strict");

const cookieSettings = {
  secure: process.env.NODE_ENV === "production" || String(sameSite).toLowerCase() === "none",
  sameSite,
  path: "/",
  maxAge: 15 * 60 * 1000,
};

export const authCookieOptions = Object.freeze({ ...cookieSettings, httpOnly: true });
export const csrfCookieOptions = Object.freeze({ ...cookieSettings, httpOnly: false });
