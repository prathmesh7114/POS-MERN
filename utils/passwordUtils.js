const crypto = require("crypto");

const HASH_PREFIX = "pbkdf2_sha256";
const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = "sha256";

const isHashedPassword = (value = "") => value.startsWith(`${HASH_PREFIX}$`);

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(String(password), salt, ITERATIONS, KEY_LENGTH, DIGEST)
    .toString("hex");

  return `${HASH_PREFIX}$${ITERATIONS}$${salt}$${hash}`;
};

const verifyPassword = (password, storedPassword = "") => {
  if (!isHashedPassword(storedPassword)) {
    return String(password) === String(storedPassword);
  }

  const [, iterations, salt, storedHash] = storedPassword.split("$");
  if (!iterations || !salt || !storedHash) {
    return false;
  }

  const hash = crypto
    .pbkdf2Sync(String(password), salt, Number(iterations), KEY_LENGTH, DIGEST)
    .toString("hex");

  if (hash.length !== storedHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(storedHash, "hex"));
};

module.exports = {
  hashPassword,
  isHashedPassword,
  verifyPassword,
};
