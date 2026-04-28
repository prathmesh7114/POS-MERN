const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  addTableController,
  deleteTableController,
  editTableController,
  getActiveTablesController,
  getTableBySlugController,
  getTablesController,
} = require("../controllers/tableController");

const router = express.Router();

router.get("/get-tables", requireAuth, getTablesController);
router.get("/active", requireAuth, getActiveTablesController);
router.get("/public/:slug", getTableBySlugController);
router.post("/add-table", requireAuth, addTableController);
router.put("/edit-table/:id", requireAuth, editTableController);
router.delete("/delete-table/:id", requireAuth, deleteTableController);

module.exports = router;
