const mongoose = require("mongoose");

const billSchema = mongoose.Schema(
  {
    billNumber: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: String,
    },
    customerName: {
      type: String,
      required: true,
    },
    countryCode: {
      type: String,
      default: "+91",
    },
    customerNumber: {
      type: String,
      required: true,
    },
    tableNumber: {
      type: String,
    },
    tableId: {
      type: String,
    },
    tableSlug: {
      type: String,
    },
    orderSource: {
      type: String,
      default: "admin",
      enum: ["admin", "qr"],
    },
    orderStatus: {
      type: String,
      default: "completed",
      enum: ["new", "accepted", "preparing", "served", "completed"],
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    subTotal: {
      type: Number,
      required: true,
    },
    tax: {
      type: Number,
      required: true,
    },
    paymentMode: {
      type: String,
      required: true,
      enum: ["cash", "upi", "split"],
    },
    paymentBreakdown: {
      cash: {
        type: Number,
        default: 0,
      },
      upi: {
        type: Number,
        default: 0,
      },
    },
    cartItems: {
        type:Array ,
        required: true,
    },
    date: {
      type: Date,
      default: Date.now(),
    },
    // time: {
    //   type: Time,
    //   default: Time.now(),
    // },
   
  },
  { timestamps: true }
);

const Bills = mongoose.model("bills", billSchema);

module.exports = Bills;
