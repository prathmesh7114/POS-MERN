import React, { useEffect, useState } from "react";
import DefaultLayout from "../components/DefaultLayout";
import axios from "axios";
import { Button, Card, Form, Input, Modal, Switch, Table, Tag, message } from "antd";
import { DeleteOutlined, DownloadOutlined, EditOutlined, PrinterOutlined, QrcodeOutlined } from "@ant-design/icons";
import { QRCodeCanvas } from "qrcode.react";
import { useDispatch } from "react-redux";
import "../styles/AdminPages.css";
import EmptyState from "../components/EmptyState";

const TablesPage = () => {
  const dispatch = useDispatch();
  const [tables, setTables] = useState([]);
  const [popupModal, setPopupModal] = useState(false);
  const [qrModal, setQrModal] = useState(false);
  const [editTable, setEditTable] = useState(null);
  const [selectedTable, setSelectedTable] = useState(null);

  const getTables = async () => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      const { data } = await axios.get("/api/tables/get-tables");
      setTables(data);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Unable to load tables");
      console.log(error);
    }
  };

  useEffect(() => {
    getTables();
    // eslint-disable-next-line
  }, []);

  const handleSubmit = async (values) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      if (editTable) {
        await axios.put(`/api/tables/edit-table/${editTable._id}`, values);
        message.success("Table updated successfully");
      } else {
        await axios.post("/api/tables/add-table", values);
        message.success("Table created successfully");
      }
      setPopupModal(false);
      setEditTable(null);
      getTables();
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error(error?.response?.data?.message || "Unable to save table");
    }
  };

  const handleDelete = async (record) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.delete(`/api/tables/delete-table/${record._id}`);
      message.success("Table deleted successfully");
      getTables();
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Unable to delete table");
      console.log(error);
    }
  };

  const downloadQr = (table) => {
    const canvas = document.getElementById(`table-qr-${table._id}`);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${table.slug}-qr.png`;
    link.click();
  };

  const printQr = (table) => {
    const canvas = document.getElementById(`table-qr-${table._id}`);
    const imageUrl = canvas.toDataURL("image/png");
    const printWindow = window.open("", "_blank", "width=500,height=700");
    printWindow.document.write(`
      <html>
        <head><title>${table.name} QR</title></head>
        <body style="font-family: Arial; text-align: center; padding: 32px;">
          <h2>${table.name}</h2>
          <img src="${imageUrl}" alt="${table.name} QR" />
          <p>${window.location.origin}/table/${table.slug}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const columns = [
    { title: "Table Name", dataIndex: "name" },
    { title: "Slug", dataIndex: "slug" },
    {
      title: "Description",
      dataIndex: "description",
      render: (value) => value || "-",
    },
    {
      title: "Status",
      dataIndex: "isActive",
      render: (value) =>
        value ? <Tag color="green">Active</Tag> : <Tag color="red">Inactive</Tag>,
    },
    {
      title: "QR",
      render: (_, record) => (
        <Button
          icon={<QrcodeOutlined />}
          onClick={() => {
            setSelectedTable(record);
            setQrModal(true);
          }}
        >
          View QR
        </Button>
      ),
    },
    {
      title: "Actions",
      render: (_, record) => (
        <div className="d-flex" style={{ gap: 12 }}>
          <EditOutlined
            style={{ cursor: "pointer" }}
            onClick={() => {
              setEditTable(record);
              setPopupModal(true);
            }}
          />
          <DeleteOutlined style={{ cursor: "pointer" }} onClick={() => handleDelete(record)} />
        </div>
      ),
    },
  ];

  return (
    <DefaultLayout>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <div className="admin-page-kicker">Table Control</div>
            <h1 className="admin-page-title">Tables & QR Codes</h1>
            <p className="admin-page-description">Manage named tables, keep QR links organized, and control which tables are active for customers.</p>
          </div>
          <div className="admin-page-actions">
            <Button type="primary" onClick={() => setPopupModal(true)}>
              Add Table
            </Button>
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">Total Tables</div>
            <p className="admin-stat-value">{tables.length}</p>
            <p className="admin-stat-note">Saved table records</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Active</div>
            <p className="admin-stat-value">{tables.filter((table) => table.isActive).length}</p>
            <p className="admin-stat-note">Available for customer scans</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Inactive</div>
            <p className="admin-stat-value">{tables.filter((table) => !table.isActive).length}</p>
            <p className="admin-stat-note">Hidden from table ordering</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">QR Ready</div>
            <p className="admin-stat-value">{tables.filter((table) => table.slug).length}</p>
            <p className="admin-stat-note">Shareable table URLs</p>
          </div>
        </div>

        {!tables.length ? (
          <Card className="admin-empty-card">
            <EmptyState
              icon={<QrcodeOutlined />}
              title="No tables created yet"
              description="Add a table to generate a QR code and start accepting customer orders directly from the table."
            />
          </Card>
        ) : (
          <div className="admin-surface">
            <Table columns={columns} dataSource={tables} rowKey="_id" bordered />
          </div>
        )}
      </div>

      {popupModal && (
        <Modal
          title={editTable ? "Edit Table" : "Add Table"}
          visible={popupModal}
          onCancel={() => {
            setPopupModal(false);
            setEditTable(null);
          }}
          footer={false}
        >
          <Form
            layout="vertical"
            initialValues={editTable || { isActive: true }}
            onFinish={handleSubmit}
          >
            <Form.Item
              name="name"
              label="Table Name"
              rules={[{ required: true, message: "Please enter a table name" }]}
            >
              <Input placeholder="Example: A1 or Family-1" />
            </Form.Item>

            <Form.Item name="slug" label="QR Slug">
              <Input placeholder="Optional custom URL slug" />
            </Form.Item>

            <Form.Item name="description" label="Description">
              <Input placeholder="Optional note such as window side" />
            </Form.Item>

            <Form.Item name="isActive" label="Active" valuePropName="checked" style={{ marginBottom: 24 }}>
              <Switch />
            </Form.Item>

            <div className="d-flex justify-content-end">
              <Button type="primary" htmlType="submit">Save</Button>
            </div>
          </Form>
        </Modal>
      )}

      {qrModal && selectedTable && (
        <Modal
          title={`${selectedTable.name} QR Code`}
          visible={qrModal}
          onCancel={() => {
            setQrModal(false);
            setSelectedTable(null);
          }}
          footer={false}
        >
          <div className="admin-qr-card">
            <QRCodeCanvas
              id={`table-qr-${selectedTable._id}`}
              value={`${window.location.origin}/table/${selectedTable.slug}`}
              size={220}
              includeMargin
            />
            <p className="admin-qr-url">
              {window.location.origin}/table/{selectedTable.slug}
            </p>
            <div className="admin-qr-actions">
              <Button onClick={async () => {
                await navigator.clipboard.writeText(`${window.location.origin}/table/${selectedTable.slug}`);
                message.success("Table link copied");
              }}>
                Copy Link
              </Button>
              <Button icon={<DownloadOutlined />} onClick={() => downloadQr(selectedTable)}>
                Download
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => printQr(selectedTable)}>
                Print
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </DefaultLayout>
  );
};

export default TablesPage;
