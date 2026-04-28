const userModel = require("../models/userModel");
const {
  hashPassword,
  isHashedPassword,
  verifyPassword,
} = require("../utils/passwordUtils");
const { createAuthToken } = require("../utils/tokenUtils");

// login user
const loginController = async (req, res) => {
  try {
    const { userId, password } = req.body;
    const user = await userModel.findOne({ userId, verified: true });

    if (user && verifyPassword(password, user.password)) {
      if (!isHashedPassword(user.password)) {
        user.password = hashPassword(password);
        await user.save();
      }

      const userResponse = user.toObject();
      delete userResponse.password;

      return res.status(200).json({
        message: "Login Success",
        user: userResponse,
        token: createAuthToken(user),
      });
    } else {
      return res.status(401).json({
        message: "Login Failed. Invalid credentials or account not verified.",
      });
    }
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};   

//register user
const registerController = async (req, res) => {
  try {
    const { name, userId, password } = req.body;

    if (!name || !userId || !password) {
      return res.status(400).json({ message: "Name, user ID, and password are required" });
    }

    const existingUser = await userModel.findOne({ userId });
    if (existingUser) {
      return res.status(400).json({ message: "User ID already exists" });
    }

    const newUser = new userModel({
      name,
      userId,
      password: hashPassword(password),
      verified: true,
    });
    await newUser.save();
    res.status(201).json({ message: "New User Added Successfully!" });
  } catch (error) {
    res.status(400).send("error", error);
    console.log(error);
  }
};



module.exports = { loginController, registerController };
