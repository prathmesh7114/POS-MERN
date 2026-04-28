const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");

const {
  getItemController,
  addItemController,
  editItemController,
  deleteItemController,
} = require("./../controllers/itemController");

const router = express.Router();

//routes
//Method - get
router.get("/get-item", getItemController);

//MEthod - POST
router.post("/add-item", requireAuth, addItemController);

//method - PUT
router.put("/edit-item", requireAuth, editItemController);

//method - DELETE
router.delete("/delete-item/:id", requireAuth, deleteItemController);

module.exports = router;
