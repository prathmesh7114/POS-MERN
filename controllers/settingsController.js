const settingsModel = require("../models/settingsModel");

const defaultSettings = {
  restaurantName: "Hotel Mama Bhache",
  restaurantPhone: "6478953245",
  restaurantAddress: "Mulshi Pune",
  restaurantEmail: "help@HotelMamabhache.com",
  gstNumber: "",
  taxRate: 18,
  receiptFooter:
    "Thank you for your order. Please contact us if you need any help.",
};

const buildSettingsPayload = (body = {}) => {
  const restaurantName = String(body.restaurantName || "").trim();
  const restaurantPhone = String(body.restaurantPhone || "").trim();
  const restaurantAddress = String(body.restaurantAddress || "").trim();
  const restaurantEmail = String(body.restaurantEmail || "").trim();
  const gstNumber = String(body.gstNumber || "").trim();
  const receiptFooter = String(body.receiptFooter || "").trim();
  const taxRate = Number(body.taxRate ?? 18);

  if (!restaurantName) {
    return { error: "Restaurant name is required" };
  }

  if (!restaurantPhone) {
    return { error: "Restaurant phone is required" };
  }

  if (!restaurantAddress) {
    return { error: "Restaurant address is required" };
  }

  if (restaurantEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(restaurantEmail)) {
    return { error: "Restaurant email is invalid" };
  }

  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    return { error: "Tax rate must be between 0 and 100" };
  }

  return {
    payload: {
      restaurantName,
      restaurantPhone,
      restaurantAddress,
      restaurantEmail,
      gstNumber,
      taxRate,
      receiptFooter,
    },
  };
};

const getSettingsController = async (req, res) => {
  try {
    let settings = await settingsModel.findOne();

    if (!settings) {
      settings = await settingsModel.create(defaultSettings);
    }

    res.status(200).json(settings);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Unable to fetch settings" });
  }
};

const updateSettingsController = async (req, res) => {
  try {
    const { error, payload } = buildSettingsPayload(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const settings = await settingsModel.findOneAndUpdate(
      {},
      payload,
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Unable to update settings" });
  }
};

module.exports = {
  getSettingsController,
  updateSettingsController,
};
