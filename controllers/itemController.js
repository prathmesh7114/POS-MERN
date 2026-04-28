const itemModel = require("../models/itemModel");

const buildItemPayload = (body = {}) => {
  const name = String(body.name || "").trim();
  const category = String(body.category || "").trim();
  const image = String(body.image || "").trim();
  const price = Number(body.price);

  if (!name) {
    return { error: "Item name is required" };
  }

  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Item price must be greater than 0" };
  }

  if (!category) {
    return { error: "Item category is required" };
  }

  if (!image) {
    return { error: "Item image URL is required" };
  }

  return {
    payload: {
      name,
      price,
      category,
      image,
      isAvailable: body.isAvailable !== false,
    },
  };
};

// get items
const getItemController = async (req, res) => {
  try {
    const items = await itemModel.find();
    res.status(200).send(items);
  } catch (error) {
    console.log(error);
  }
};    

//add items
const addItemController = async (req, res) => {
  try {
    const { error, payload } = buildItemPayload(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const newItem = new itemModel(payload);
    await newItem.save();
    res.status(201).json({ message: "Item Created Successfully!" });
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: "Unable to create item" });
  }
};

//update item
const editItemController = async (req, res) => {
  try {
    const { itemId } = req.body;

    if (!itemId) {
      return res.status(400).json({ message: "Item ID is required" });
    }

    const { error, payload } = buildItemPayload(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const updatedItem = await itemModel.findOneAndUpdate({ _id: itemId }, payload, {
      new: true,
    });

    if (!updatedItem) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.status(200).json({ message: "Item updated successfully" });
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: "Unable to update item" });
  }
};

//delete item
const deleteItemController = async (req, res) => {
  try {
    const itemId = req.params.id; // Get itemId from URL parameter
    const deletedItem = await itemModel.findByIdAndDelete(itemId);

    if (!deletedItem) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.status(200).json({ message: "Item Deleted Successfully" });

  } catch (error) {
    res.status(400).json({ message: "Error deleting item", error });
    console.log(error);
  }
};

module.exports = { getItemController, addItemController, editItemController, deleteItemController };
