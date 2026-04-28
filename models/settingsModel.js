const mongoose = require("mongoose");

const settingsSchema = mongoose.Schema(
  {
    restaurantName: {
      type: String,
      default: "Hotel Mama Bhache",
      trim: true,
    },
    restaurantPhone: {
      type: String,
      default: "6478953245",
      trim: true,
    },
    restaurantAddress: {
      type: String,
      default: "Mulshi Pune",
      trim: true,
    },
    restaurantEmail: {
      type: String,
      default: "help@HotelMamabhache.com",
      trim: true,
    },
    gstNumber: {
      type: String,
      default: "",
      trim: true,
    },
    taxRate: {
      type: Number,
      default: 18,
      min: 0,
    },
    receiptFooter: {
      type: String,
      default: "Thank you for your order. Please contact us if you need any help.",
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("settings", settingsSchema);
