const billsModel = require("../models/billsModel");
const itemModel = require("../models/itemModel");
const settingsModel = require("../models/settingsModel");
const tableModel = require("../models/tableModel");

const ORDER_STATUSES = ["new", "accepted", "preparing", "served", "completed"];
const PAYMENT_MODES = ["cash", "upi", "split"];

const calculateTax = (subTotal, taxRate) =>
  Number(((subTotal / 100) * Number(taxRate || 0)).toFixed(2));
const generateBillNumber = () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const timePart = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(
    2,
    "0"
  )}${String(now.getSeconds()).padStart(2, "0")}`;
  const randomPart = Math.floor(100 + Math.random() * 900);
  return `INV-${datePart}-${timePart}-${randomPart}`;
};

const sanitizeCartItems = async (cartItems = []) => {
  if (!Array.isArray(cartItems) || !cartItems.length) {
    return [];
  }

  const itemIds = cartItems
    .map((item) => item?._id)
    .filter(Boolean);

  const storedItems = await itemModel.find({ _id: { $in: itemIds } });
  const itemMap = new Map(
    storedItems.map((item) => [String(item._id), item])
  );

  return cartItems.map((item) => {
    const savedItem = itemMap.get(String(item?._id));
    const quantity = Number(item?.quantity || 0);

      if (!savedItem || !Number.isFinite(quantity) || quantity <= 0) {
        return null;
      }

      if (savedItem.isAvailable === false) {
        return null;
      }

    return {
      _id: savedItem._id,
      name: savedItem.name,
      image: savedItem.image,
      category: savedItem.category,
      price: Number(savedItem.price),
      quantity,
    };
  }).filter(Boolean);
};

const buildPaymentBreakdown = (paymentMode, paymentBreakdown, totalAmount) => {
  if (paymentMode === "cash") {
    return {
      cash: totalAmount,
      upi: 0,
    };
  }

  if (paymentMode === "upi") {
    return {
      cash: 0,
      upi: totalAmount,
    };
  }

  const cash = Number(paymentBreakdown?.cash || 0);
  const upi = Number(paymentBreakdown?.upi || 0);
  const breakdownTotal = Number((cash + upi).toFixed(2));

  if (cash < 0 || upi < 0) {
    return null;
  }

  if (Number(totalAmount.toFixed(2)) !== breakdownTotal) {
    return null;
  }

  return { cash, upi };
};

const validateCustomerDetails = (body = {}) => {
  const customerName = String(body.customerName || "").trim();
  const countryCode = String(body.countryCode || "+91").trim();
  const customerNumber = String(body.customerNumber || "").trim();

  if (!customerName) {
    return { error: "Customer name is required" };
  }

  if (!/^\+?[0-9]{1,4}$/.test(countryCode)) {
    return { error: "Country code is invalid" };
  }

  if (!/^[0-9]{10}$/.test(customerNumber)) {
    return { error: "Customer number must be 10 digits" };
  }

  return {
    payload: {
      customerName,
      countryCode,
      customerNumber,
    },
  };
};

//add items
const addBillsController = async (req, res) => {
  try {
    const orderSource = req.body.orderSource === "qr" ? "qr" : "admin";
    const paymentMode = String(req.body.paymentMode || "").toLowerCase();
    const sanitizedCartItems = await sanitizeCartItems(req.body.cartItems);
    const settings = await settingsModel.findOne();
    const taxRate = Number(settings?.taxRate ?? 18);
    const customerValidation = validateCustomerDetails(req.body);

    if (customerValidation.error) {
      return res.status(400).json({ message: customerValidation.error });
    }

    if (!sanitizedCartItems.length) {
      return res.status(400).json({ message: "Please add at least one valid item" });
    }

    if (!PAYMENT_MODES.includes(paymentMode)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    if (orderSource === "admin" && !req.user) {
      return res.status(401).json({ message: "Authentication required for admin bills" });
    }

    const subTotal = sanitizedCartItems.reduce(
      (total, item) => total + Number(item.price) * Number(item.quantity),
      0
    );
    const tax = calculateTax(subTotal, taxRate);
    const totalAmount = Number((subTotal + tax).toFixed(2));
    const resolvedPaymentBreakdown = buildPaymentBreakdown(
      paymentMode,
      req.body.paymentBreakdown,
      totalAmount
    );

    if (!resolvedPaymentBreakdown) {
      return res.status(400).json({
        message: "Payment split must match the exact total amount",
      });
    }

    let tableFields = {};
    if (orderSource === "qr") {
      const table = await tableModel.findOne({
        _id: req.body.tableId,
        slug: req.body.tableSlug,
        isActive: true,
      });

      if (!table) {
        return res.status(400).json({ message: "Invalid or inactive table" });
      }

      tableFields = {
        tableId: String(table._id),
        tableSlug: table.slug,
        tableNumber: table.name,
      };
    }

    const newBill = new billsModel({
      billNumber: generateBillNumber(),
      customerName: customerValidation.payload.customerName,
      countryCode: customerValidation.payload.countryCode,
      customerNumber: customerValidation.payload.customerNumber,
      paymentMode,
      paymentBreakdown: resolvedPaymentBreakdown,
      userId: orderSource === "admin" ? String(req.user._id) : req.body.userId,
      cartItems: sanitizedCartItems,
      subTotal,
      tax,
      totalAmount,
      orderSource,
      orderStatus: orderSource === "qr" ? "new" : "completed",
      ...tableFields,
    });

    await newBill.save();
    res.status(201).json({
      message: "Bill created successfully",
      bill: newBill,
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong" });
    console.log(error);
  }
};

// get bills data
const getBillsController = async (req, res) => {
  try {
    const bills = await billsModel.find().sort({ createdAt: -1 });
    res.status(200).json(bills);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Unable to fetch bills" });
  }
};    

const getPublicOrderTrackingController = async (req, res) => {
  try {
    const { id } = req.params;
    const { tableSlug } = req.query;

    const bill = await billsModel.findById(id);

    if (!bill || bill.orderSource !== "qr") {
      return res.status(404).json({ message: "Order not found" });
    }

    if (tableSlug && bill.tableSlug !== tableSlug) {
      return res.status(404).json({ message: "Order not found" });
    }

    return res.status(200).json({
      _id: bill._id,
      billNumber: bill.billNumber,
      customerName: bill.customerName,
      tableNumber: bill.tableNumber,
      tableSlug: bill.tableSlug,
      totalAmount: bill.totalAmount,
      orderStatus: bill.orderStatus,
      cartItems: bill.cartItems,
      createdAt: bill.createdAt,
      date: bill.date,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Unable to fetch order status" });
  }
};

const updateBillStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const existingBill = await billsModel.findById(id);
    if (!existingBill) {
      return res.status(404).json({ message: "Bill not found" });
    }

    const currentIndex = ORDER_STATUSES.indexOf(existingBill.orderStatus || "completed");
    const nextStatuses = ORDER_STATUSES.slice(currentIndex + 1, currentIndex + 3);

    if (!nextStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: `Order can only move to ${nextStatuses.join(" or ") || "a later status"}`,
      });
    }

    const updatedBill = await billsModel.findByIdAndUpdate(
      id,
      { orderStatus },
      { new: true }
    );

    res.status(200).json({
      message: "Order status updated successfully",
      bill: updatedBill,
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating order status", error });
    console.log(error);
  }
};

//delete biil
const deleteBillsController = async (req, res) => {
  try {
    const billId = req.params.id; // Get billId from URL parameter
await billsModel.findByIdAndDelete(billId);
res.status(200).json({ message: "Bill Deleted Successfully" });

  } catch (error) {
    res.status(400).json({ message: "Error deleting Bill", error });
    console.log(error);
  }
};

module.exports = {
  addBillsController,
  getBillsController,
  getPublicOrderTrackingController,
  updateBillStatusController,
  deleteBillsController,
};
