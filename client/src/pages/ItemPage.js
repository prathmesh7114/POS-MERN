import React, { useEffect, useState } from "react";
import DefaultLayout from "../components/DefaultLayout";
import { useDispatch } from "react-redux";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import axios from "axios";
import { Button, Card, Form, Input, Modal, Select, Switch, Table, Tag, message } from "antd";
import EmptyState from "../components/EmptyState";

const ItemPage = () => {
  const dispatch = useDispatch();
  const [itemsData, setItemsData] = useState([]);
  const [popupModal, setPopupModal] = useState(false);
  const [popupModalForCategory, setPopupModalForCategory] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editCategory, setEditCategory] = useState(null);

  const getAllItems = async () => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      const { data } = await axios.get("/api/items/get-item");
      setItemsData(data);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      console.log(error);
    }
  };

  const getCategories = async () => {
    try {
      const { data } = await axios.get("/api/categories/get-categories");
      setCategories(data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getAllItems();
    getCategories();
    // eslint-disable-next-line
  }, []);

  const handleDelete = async (record) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.delete(`/api/items/delete-item/${record._id}`);
      message.success("Item Deleted Successfully");
      getAllItems();
      setPopupModal(false);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Something Went Wrong");
      console.log(error);
    }
  };

  const columns = [
    { title: "Name", dataIndex: "name" },
    { title: "Image", dataIndex: "image", render: (image, record) => <img src={image} alt={record.name} height="60" width="60" /> },
    { title: "Price", dataIndex: "price" },
    { title: "Category", dataIndex: "category" },
    {
      title: "Availability",
      dataIndex: "isAvailable",
      render: (value) => (value ? <Tag color="green">Available</Tag> : <Tag color="red">Sold Out</Tag>),
    },
    {
      title: "Actions",
      dataIndex: "_id",
      render: (_, record) => (
        <div>
          <EditOutlined
            style={{ cursor: "pointer" }}
            onClick={() => {
              setEditItem(record);
              setPopupModal(true);
            }}
          />
          <DeleteOutlined style={{ cursor: "pointer", marginLeft: 12 }} onClick={() => handleDelete(record)} />
        </div>
      ),
    },
  ];

  const handleSubmit = async (value) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      if (editItem === null) {
        await axios.post("/api/items/add-item", value);
        message.success("Item Added Successfully");
      } else {
        await axios.put("/api/items/edit-item", { ...value, itemId: editItem._id });
        message.success("Item Updated Successfully");
      }
      getAllItems();
      setPopupModal(false);
      setEditItem(null);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Something Went Wrong");
      console.log(error);
    }
  };

  const handleAddCategory = async (values) => {
    try {
      if (editCategory) {
        await axios.put(`/api/categories/edit-category/${editCategory._id}`, values);
        message.success("Category Updated Successfully");
      } else {
        await axios.post("/api/categories/add-category", values);
        message.success("Category Added Successfully");
      }
      setPopupModalForCategory(false);
      setEditCategory(null);
      getCategories();
    } catch (error) {
      message.error("Something Went Wrong");
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await axios.delete(`/api/categories/delete-category/${id}`);
      message.success("Category Deleted Successfully");
      await getCategories();
    } catch (error) {
      message.error("Something Went Wrong");
    }
  };

  return (
    <DefaultLayout>
      <div className="d-flex justify-content-between">
        <h1>Categories</h1>
        <Button type="primary" onClick={() => setPopupModalForCategory(true)}>
          Add Category
        </Button>
      </div>

      {!categories.length ? (
        <Card className="admin-empty-card">
          <EmptyState
            title="No categories yet"
            description="Create your first category to organize the menu into clear sections for staff and customers."
          />
        </Card>
      ) : (
        <Table
          dataSource={categories}
          rowKey="_id"
          columns={[
            { title: "Name", dataIndex: "name", key: "name" },
            {
              title: "Image",
              dataIndex: "imageUrl",
              key: "imageUrl",
              render: (url) => <img src={url} alt="category" height="40" width="60" />,
            },
            {
              title: "Actions",
              key: "actions",
              render: (_, record) => (
                <>
                  <EditOutlined
                    style={{ cursor: "pointer", marginRight: 10 }}
                    onClick={() => {
                      setEditCategory(record);
                      setPopupModalForCategory(true);
                    }}
                  />
                  <DeleteOutlined style={{ cursor: "pointer" }} onClick={() => handleDeleteCategory(record._id)} />
                </>
              ),
            },
          ]}
        />
      )}

      {popupModalForCategory && (
        <Modal
          title={editCategory ? "Edit Category" : "Add New Category"}
          visible={popupModalForCategory}
          onCancel={() => {
            setPopupModalForCategory(false);
            setEditCategory(null);
          }}
          footer={null}
        >
          <Form layout="vertical" initialValues={editCategory} onFinish={handleAddCategory}>
            <Form.Item name="name" label="Category Name" rules={[{ required: true, message: "Please enter category name!" }]}> 
              <Input />
            </Form.Item>
            <Form.Item name="imageUrl" label="Image URL" rules={[{ required: true, message: "Please enter image URL!" }]}> 
              <Input />
            </Form.Item>
            <div className="d-flex justify-content-end">
              <Button type="primary" htmlType="submit">SAVE</Button>
            </div>
          </Form>
        </Modal>
      )}

      <div className="d-flex justify-content-between" style={{ marginTop: 24 }}>
        <h1>Item List</h1>
        <Button type="primary" onClick={() => setPopupModal(true)}>Add Item</Button>
      </div>

      {!itemsData.length ? (
        <Card className="admin-empty-card">
          <EmptyState
            title="No menu items added"
            description="Start with your best-selling dishes so the menu feels full and customers can order right away."
          />
        </Card>
      ) : (
        <Table columns={columns} dataSource={itemsData} bordered rowKey="_id" />
      )}

      {popupModal && (
        <Modal
          title={`${editItem !== null ? "Edit Item " : "Add New Item"}`}
          visible={popupModal}
          onCancel={() => {
            setEditItem(null);
            setPopupModal(false);
          }}
          footer={false}
        >
          <Form layout="vertical" initialValues={editItem || { isAvailable: true }} onFinish={handleSubmit}>
            <Form.Item name="name" label="Name" rules={[{ required: true, message: "Please enter item name!" }]}> 
              <Input />
            </Form.Item>
            <Form.Item name="price" label="Price" rules={[{ required: true, message: "Please enter price!" }]}> 
              <Input />
            </Form.Item>
            <Form.Item name="image" label="Image URL" rules={[{ required: true, message: "Please enter image URL!" }]}> 
              <Input />
            </Form.Item>
            <Form.Item name="category" label="Category" rules={[{ required: true, message: "Please select item category!" }]}> 
              <Select placeholder="Select a category" loading={!categories.length}>
                {categories.map((category) => (
                  <Select.Option key={category._id} value={category.name}>
                    {category.name}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="isAvailable" label="Available" valuePropName="checked" initialValue={true}>
              <Switch />
            </Form.Item>
            <div className="d-flex justify-content-end">
              <Button type="primary" htmlType="submit">SAVE</Button>
            </div>
          </Form>
        </Modal>
      )}
    </DefaultLayout>
  );
};

export default ItemPage;
