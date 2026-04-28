const userModel = require("../models/userModel");
const { verifyAuthToken } = require("../utils/tokenUtils");

const getTokenFromRequest = (req) => {
  const authHeader = req.headers.authorization || "";

  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return "";
};

const attachUserFromToken = async (req) => {
  const payload = verifyAuthToken(getTokenFromRequest(req));

  if (!payload?.sub) {
    return null;
  }

  const user = await userModel.findById(payload.sub).select("-password");

  if (!user || !user.verified) {
    return null;
  }

  req.user = user;
  return user;
};

const requireAuth = async (req, res, next) => {
  try {
    const user = await attachUserFromToken(req);

    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    next();
  } catch (error) {
    console.log(error);
    res.status(401).json({ message: "Authentication required" });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    await attachUserFromToken(req);
    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  optionalAuth,
  requireAuth,
};
