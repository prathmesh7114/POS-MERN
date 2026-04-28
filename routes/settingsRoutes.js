const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  getSettingsController,
  updateSettingsController,
} = require("../controllers/settingsController");

const router = express.Router();

router.get("/get-settings", getSettingsController);
router.put("/update-settings", requireAuth, updateSettingsController);

module.exports = router;
