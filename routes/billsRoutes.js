const express = require("express");
const { optionalAuth, requireAuth } = require("../middleware/authMiddleware");
const {
    addBillsController,
    getBillsController,
    getPublicOrderTrackingController,
    updateBillStatusController,
    deleteBillsController,
} = require("./../controllers/billsController");

const router = express.Router();

//routes

//MEthod - POST
router.post("/add-bills", optionalAuth, addBillsController);

//MEthod - GET
router.get("/get-bills", requireAuth, getBillsController);
router.get("/track/:id", getPublicOrderTrackingController);

//Method - PUT
router.put("/update-status/:id", requireAuth, updateBillStatusController);

//Method - delete
router.delete("/delete-bills/:id", requireAuth, deleteBillsController);
  


module.exports = router;
