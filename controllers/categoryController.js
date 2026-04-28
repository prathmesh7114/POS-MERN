const Category = require("../models/categoryModel");

const buildCategoryPayload = (body = {}) => {
  const name = String(body.name || "").trim();
  const imageUrl = String(body.imageUrl || "").trim();

  if (!name) {
    return { error: "Category name is required" };
  }

  if (!imageUrl) {
    return { error: "Category image URL is required" };
  }

  return { payload: { name, imageUrl } };
};

// Get all categories
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: "Error fetching categories", error });
  }
};

// Add a new category
const addCategory = async (req, res) => {
  try {
    const { error, payload } = buildCategoryPayload(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const existingCategory = await Category.findOne({ name: payload.name });
    if (existingCategory) {
      return res.status(400).json({ message: "Category already exists" });
    }

    const newCategory = new Category(payload);
    await newCategory.save();
    res.status(201).json({ message: "Category added successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error adding category", error });
  }
};


// Edit a category
const editCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { error, payload } = buildCategoryPayload(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const existingCategory = await Category.findOne({
      name: payload.name,
      _id: { $ne: id },
    });

    if (existingCategory) {
      return res.status(400).json({ message: "Category already exists" });
    }

    const updatedCategory = await Category.findByIdAndUpdate(id, payload, { new: true });
    
    if (!updatedCategory) {
      return res.status(404).json({ message: "Category not found" });
    }

    res.status(200).json({ message: "Category updated successfully", updatedCategory });
  } catch (error) {
    res.status(500).json({ message: "Error updating category", error });
  }
};


// Delete a category
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedCategory = await Category.findByIdAndDelete(id);

    if (!deletedCategory) {
      return res.status(404).json({ message: "Category not found" });
    }

    res.status(200).json({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting category", error });
  }
};

module.exports = { getCategories, addCategory, deleteCategory, editCategory  };
