const crypto = require("crypto");

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const getSecret = () =>
  process.env.AUTH_TOKEN_SECRET ||
  process.env.JWT_SECRET ||
  process.env.MONGO_URI ||
  "pos-mern-development-secret";

const base64UrlEncode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const sign = (value) =>
  crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");

const createAuthToken = (user) => {
  const payload = {
    sub: String(user._id),
    userId: user.userId,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = base64UrlEncode(payload);
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
};

const verifyAuthToken = (token = "") => {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature || sign(encodedPayload) !== signature) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));

    if (!payload.exp || payload.exp < Date.now()) {
      return null;
    }

    return payload;
  } catch (error) {
    return null;
  }
};

module.exports = {
  createAuthToken,
  verifyAuthToken,
};
