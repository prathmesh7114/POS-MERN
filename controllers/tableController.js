const tableModel = require("../models/tableModel");

const normalizeSlug = (value = "") =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const buildTablePayload = (body = {}) => {
  const name = String(body.name || "").trim();
  const slug = normalizeSlug(body.slug || name);

  if (!name) {
    return { error: "Table name is required" };
  }

  if (!slug) {
    return { error: "Table slug is required" };
  }

  return {
    payload: {
      name,
      slug,
      description: String(body.description || "").trim(),
      isActive: body.isActive !== false,
    },
  };
};

const getTablesController = async (req, res) => {
  try {
    const tables = await tableModel.find().sort({ createdAt: -1 });
    res.status(200).send(tables);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to fetch tables" });
  }
};

const getActiveTablesController = async (req, res) => {
  try {
    const tables = await tableModel.find({ isActive: true }).sort({ name: 1 });
    res.status(200).send(tables);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to fetch active tables" });
  }
};

const getTableBySlugController = async (req, res) => {
  try {
    const table = await tableModel.findOne({
      slug: req.params.slug,
      isActive: true,
    });

    if (!table) {
      return res.status(404).send({ message: "Table not found" });
    }

    res.status(200).send(table);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to fetch table" });
  }
};

const addTableController = async (req, res) => {
  try {
    const { error, payload } = buildTablePayload(req.body);

    if (error) {
      return res.status(400).send({ message: error });
    }

    const { slug } = payload;
    const existingTable = await tableModel.findOne({ slug });

    if (existingTable) {
      return res.status(400).send({ message: "Table slug already exists" });
    }

    const newTable = new tableModel(payload);

    await newTable.save();
    res.status(201).send({ message: "Table created successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to create table" });
  }
};

const editTableController = async (req, res) => {
  try {
    const { error, payload } = buildTablePayload(req.body);

    if (error) {
      return res.status(400).send({ message: error });
    }

    const { slug } = payload;
    const existingTable = await tableModel.findOne({
      slug,
      _id: { $ne: req.params.id },
    });

    if (existingTable) {
      return res.status(400).send({ message: "Table slug already exists" });
    }

    const updatedTable = await tableModel.findByIdAndUpdate(
      req.params.id,
      payload,
      { new: true }
    );

    if (!updatedTable) {
      return res.status(404).send({ message: "Table not found" });
    }

    res.status(200).send({ message: "Table updated successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to update table" });
  }
};

const deleteTableController = async (req, res) => {
  try {
    const deletedTable = await tableModel.findByIdAndDelete(req.params.id);

    if (!deletedTable) {
      return res.status(404).send({ message: "Table not found" });
    }

    res.status(200).send({ message: "Table deleted successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Unable to delete table" });
  }
};

module.exports = {
  addTableController,
  deleteTableController,
  editTableController,
  getActiveTablesController,
  getTableBySlugController,
  getTablesController,
};
