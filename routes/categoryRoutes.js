const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  addCategory,
  deleteCategory,
  editCategory,
  getCategories,
} = require("../controllers/categoryController");

const router = express.Router();

router.get("/get-categories", getCategories);
router.post("/add-category", requireAuth, addCategory);
router.put("/edit-category/:id", requireAuth, editCategory);
router.delete("/delete-category/:id", requireAuth, deleteCategory);

module.exports = router;
