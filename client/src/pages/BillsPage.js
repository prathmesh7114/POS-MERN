import React, { useEffect, useMemo, useRef, useState } from "react";
import DefaultLayout from "../components/DefaultLayout";
import { useDispatch } from "react-redux";
import { DeleteOutlined, DownloadOutlined, EyeOutlined, QrcodeOutlined, ReloadOutlined } from "@ant-design/icons";
import { useReactToPrint } from "react-to-print";
import { QRCodeCanvas } from "qrcode.react";
import axios from "axios";
import { Button, Card, Col, Input, Modal, Row, Select, Table, Tag, message } from "antd";
import "../styles/InvoiceStyles.css";
import "../styles/AdminPages.css";
import { getNextOrderStatuses, renderOrderStatusBadge } from "../utils/orderStatus";
import EmptyState from "../components/EmptyState";

const BillsPage = () => {
  const componentRef = useRef();
  const dispatch = useDispatch();
  const [billsData, setBillsData] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);
  const [popupModal, setPopupModal] = useState(false);
  const [qrModal, setQrModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [filters, setFilters] = useState({
    search: "",
    dateFrom: "",
    dateTo: "",
    tableNumber: "",
    paymentMode: "",
    orderSource: "",
  });
  const getBillLabel = (bill) => bill.billNumber || `INV-${String(bill._id || "").slice(-6)}`;

  const getAllBills = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        dispatch({ type: "SHOW_LOADING" });
      }

      const { data } = await axios.get("/api/bills/get-bills");
      setBillsData((previousBills) => {
        if (previousBills.length && silent) {
          const previousIds = new Set(previousBills.map((bill) => bill._id));
          const newQrOrders = data.filter(
            (bill) => bill.orderSource === "qr" && !previousIds.has(bill._id)
          );

          if (newQrOrders.length) {
            message.info(`${newQrOrders.length} new QR order received`);
          }
        }

        return data;
      });

      if (!silent) {
        dispatch({ type: "HIDE_LOADING" });
      }
    } catch (error) {
      if (!silent) {
        dispatch({ type: "HIDE_LOADING" });
      }
      console.log(error);
    }
  };

  const getTables = async () => {
    try {
      const { data } = await axios.get("/api/tables/active");
      setTables(data);
    } catch (error) {
      console.log(error);
    }
  };

  const getSettings = async () => {
    try {
      const { data } = await axios.get("/api/settings/get-settings");
      setSettings(data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getAllBills();
    getTables();
    getSettings();
    const interval = setInterval(() => {
      getAllBills({ silent: true });
    }, 10000);

    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, []);

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
  });

  const handleDelete = async (record) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.delete(`/api/bills/delete-bills/${record._id}`);
      message.success("Bill deleted successfully");
      getAllBills();
      setPopupModal(false);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Something went wrong");
      console.log(error);
    }
  };

  const handleStatusUpdate = async (record, orderStatus) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.put(`/api/bills/update-status/${record._id}`, { orderStatus });
      message.success(`Order moved to ${orderStatus}`);
      if (selectedBill?._id === record._id) {
        setSelectedBill((currentBill) => ({
          ...currentBill,
          orderStatus,
        }));
      }
      await getAllBills();
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error(error?.response?.data?.message || "Unable to update order status");
      console.log(error);
    }
  };

  const renderNextStatusButtons = (record, compact = false) => {
    const nextStatuses = getNextOrderStatuses(record.orderStatus);

    if (!nextStatuses.length) {
      return <Tag color="green">Done</Tag>;
    }

    return (
      <div className="d-flex" style={{ gap: 8, flexWrap: "wrap" }}>
        {nextStatuses.map((status) => (
          <Button
            key={status}
            size={compact ? "small" : "middle"}
            type={status === "completed" ? "default" : "primary"}
            onClick={() => handleStatusUpdate(record, status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Button>
        ))}
      </div>
    );
  };

  const filteredBills = useMemo(() => {
    return billsData.filter((bill) => {
      const billDate = new Date(bill.date || bill.createdAt);
      const searchTarget = `${getBillLabel(bill)} ${bill.customerName || ""}`.toLowerCase();
      const matchesSearch = !filters.search || searchTarget.includes(filters.search.toLowerCase());
      const matchesTable = !filters.tableNumber || bill.tableNumber === filters.tableNumber;
      const matchesPayment = !filters.paymentMode || bill.paymentMode === filters.paymentMode;
      const matchesSource = !filters.orderSource || bill.orderSource === filters.orderSource;
      const matchesDateFrom = !filters.dateFrom || billDate >= new Date(`${filters.dateFrom}T00:00:00`);
      const matchesDateTo = !filters.dateTo || billDate <= new Date(`${filters.dateTo}T23:59:59`);

      return matchesSearch && matchesTable && matchesPayment && matchesSource && matchesDateFrom && matchesDateTo;
    });
  }, [billsData, filters]);

  const todayBills = useMemo(() => {
    const today = new Date().toDateString();
    return billsData.filter((bill) => new Date(bill.date || bill.createdAt).toDateString() === today);
  }, [billsData]);

  const todayRevenue = useMemo(
    () => todayBills.reduce((total, bill) => total + Number(bill.totalAmount || 0), 0),
    [todayBills]
  );

  const qrOrders = filteredBills.filter((bill) => bill.orderSource === "qr");
  const pendingOrders = filteredBills.filter((bill) => bill.orderStatus !== "completed");

  const exportFilteredBills = () => {
    const headers = [
      "Bill Number",
      "Date",
      "Customer Name",
      "Contact",
      "Table",
      "Source",
      "Payment",
      "Cash",
      "UPI",
      "Subtotal",
      "Tax",
      "Total",
    ];

    const rows = filteredBills.map((bill) => [
      getBillLabel(bill),
      new Date(bill.date || bill.createdAt).toLocaleString(),
      bill.customerName,
      `${bill.countryCode || ""} ${bill.customerNumber || ""}`.trim(),
      bill.tableNumber || "Counter",
      bill.orderSource,
      bill.paymentMode,
      bill.paymentBreakdown?.cash || 0,
      bill.paymentBreakdown?.upi || 0,
      bill.subTotal,
      bill.tax,
      bill.totalAmount,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bills-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { title: "Bill No", render: (_, record) => getBillLabel(record) },
    { title: "Customer Name", dataIndex: "customerName" },
    {
      title: "Contact No",
      render: (_, record) => `${record.countryCode || ""} ${record.customerNumber || ""}`.trim(),
    },
    {
      title: "Table",
      dataIndex: "tableNumber",
      render: (value) => value || "-",
    },
    {
      title: "Source",
      dataIndex: "orderSource",
      render: (value) => (value === "qr" ? <Tag color="blue">QR Order</Tag> : <Tag>Admin POS</Tag>),
    },
    {
      title: "Payment",
      dataIndex: "paymentMode",
      render: (value, record) => (
        <div>
          <Tag color={value === "split" ? "gold" : "default"}>{(value || "-").toUpperCase()}</Tag>
          {value === "split" && (
            <div className="admin-inline-note">
              Cash Rs. {record.paymentBreakdown?.cash || 0} / UPI Rs. {record.paymentBreakdown?.upi || 0}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Live Status",
      dataIndex: "orderStatus",
      render: (value, record) =>
        renderOrderStatusBadge(value, {
          newLabel: record.orderSource === "qr" ? "New Order" : "New",
        }),
    },
    {
      title: "Track Order",
      render: (_, record) => renderNextStatusButtons(record, true),
    },
    { title: "Total Amount", dataIndex: "totalAmount" },
    {
      title: "Actions",
      dataIndex: "_id",
      render: (_, record) => (
        <div className="d-flex" style={{ gap: 12 }}>
          <EyeOutlined
            style={{ cursor: "pointer" }}
            onClick={() => {
              setSelectedBill(record);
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
            <div className="admin-page-kicker">Billing Hub</div>
            <h1 className="admin-page-title">Invoices & History</h1>
            <p className="admin-page-description">
              Filter bills, export reports, track today&apos;s sales, and review split payments and invoice numbers from one place.
            </p>
          </div>
          <div className="admin-page-actions">
            <Button icon={<ReloadOutlined />} onClick={() => getAllBills()}>
              Refresh
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportFilteredBills} disabled={!filteredBills.length}>
              Download Report
            </Button>
            <Button type="primary" icon={<QrcodeOutlined />} onClick={() => setQrModal(true)}>
              Table QR Codes
            </Button>
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">Filtered Bills</div>
            <p className="admin-stat-value">{filteredBills.length}</p>
            <p className="admin-stat-note">Current search results</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">QR Orders</div>
            <p className="admin-stat-value">{qrOrders.length}</p>
            <p className="admin-stat-note">Placed from table scans</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Pending</div>
            <p className="admin-stat-value">{pendingOrders.length}</p>
            <p className="admin-stat-note">Still in progress</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Today&apos;s Revenue</div>
            <p className="admin-stat-value">Rs. {todayRevenue.toFixed(2)}</p>
            <p className="admin-stat-note">{todayBills.length} bills today</p>
          </div>
        </div>

        <Card className="admin-filter-card">
          <div className="admin-filter-grid">
            <Input
              placeholder="Search by bill no or customer"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(event) => setFilters((current) => ({ ...current, dateFrom: event.target.value }))}
            />
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(event) => setFilters((current) => ({ ...current, dateTo: event.target.value }))}
            />
            <Select
              placeholder="Filter by table"
              allowClear
              value={filters.tableNumber || undefined}
              onChange={(value) => setFilters((current) => ({ ...current, tableNumber: value || "" }))}
            >
              {tables.map((table) => (
                <Select.Option key={table._id} value={table.name}>
                  {table.name}
                </Select.Option>
              ))}
            </Select>
            <Select
              placeholder="Filter by payment"
              allowClear
              value={filters.paymentMode || undefined}
              onChange={(value) => setFilters((current) => ({ ...current, paymentMode: value || "" }))}
            >
              <Select.Option value="cash">Cash</Select.Option>
              <Select.Option value="upi">UPI</Select.Option>
              <Select.Option value="split">Split</Select.Option>
            </Select>
            <Select
              placeholder="Filter by source"
              allowClear
              value={filters.orderSource || undefined}
              onChange={(value) => setFilters((current) => ({ ...current, orderSource: value || "" }))}
            >
              <Select.Option value="admin">Admin POS</Select.Option>
              <Select.Option value="qr">QR Order</Select.Option>
            </Select>
          </div>
        </Card>

        {!filteredBills.length ? (
          <Card className="admin-empty-card">
            <EmptyState
              title="No bills match these filters"
              description="Try widening the date range or clearing a filter to bring matching invoices back into view."
            />
          </Card>
        ) : (
          <div className="admin-surface">
            <Table columns={columns} dataSource={filteredBills} bordered rowKey="_id" />
          </div>
        )}
      </div>

      {popupModal && selectedBill && (
        <Modal
          title={`Invoice Details - ${getBillLabel(selectedBill)}`}
          visible={popupModal}
          onCancel={() => {
            setPopupModal(false);
            setSelectedBill(null);
          }}
          footer={false}
        >
          <div id="invoice-POS" ref={componentRef}>
            <center id="top">
              <div className="logo" />
              <div className="info">
                <h2>{settings?.restaurantName || "Hotel Mama Bhache"}</h2>
                <p>
                  Contact: {settings?.restaurantPhone || "-"} | {settings?.restaurantAddress || "-"}
                </p>
              </div>
            </center>
            <div id="mid">
              <div className="mt-2">
                <p>
                  Invoice No : <b>{getBillLabel(selectedBill)}</b>
                  <br />
                  Customer Name : <b>{selectedBill.customerName}</b>
                  <br />
                  Phone No : <b>{selectedBill.countryCode || ""} {selectedBill.customerNumber}</b>
                  <br />
                  Table No : <b>{selectedBill.tableNumber || "Counter"}</b>
                  <br />
                  Order Type : <b>{selectedBill.orderSource === "qr" ? "QR Order" : "Admin POS"}</b>
                  <br />
                  Status : <b>{selectedBill.orderStatus || "completed"}</b>
                  <br />
                  Date : <b>{new Date(selectedBill.date || selectedBill.createdAt).toLocaleString()}</b>
                  <br />
                  Payment Mode : <b>{selectedBill.paymentMode}</b>
                  <br />
                  {selectedBill.paymentMode === "split" && (
                    <>
                      Split : <b>Cash Rs. {selectedBill.paymentBreakdown?.cash || 0} / UPI Rs. {selectedBill.paymentBreakdown?.upi || 0}</b>
                      <br />
                    </>
                  )}
                </p>
                <hr style={{ margin: "5px" }} />
              </div>
            </div>
            <div id="bot">
              <div id="table">
                <table>
                  <tbody>
                    <tr className="tabletitle">
                      <td className="item"><h2>Item</h2></td>
                      <td className="Hours"><h2>Qty</h2></td>
                      <td className="Rate"><h2>Price</h2></td>
                      <td className="Rate"><h2>Total</h2></td>
                    </tr>
                    {selectedBill.cartItems.map((item, index) => (
                      <tr className="service" key={`${item._id || item.name}-${index}`}>
                        <td className="tableitem"><p className="itemtext">{item.name}</p></td>
                        <td className="tableitem"><p className="itemtext">{item.quantity}</p></td>
                        <td className="tableitem"><p className="itemtext">{item.price}</p></td>
                        <td className="tableitem"><p className="itemtext">{item.quantity * item.price}</p></td>
                      </tr>
                    ))}
                    <tr className="tabletitle">
                      <td />
                      <td />
                      <td className="Rate"><h2>Tax</h2></td>
                      <td className="payment"><h2>Rs. {selectedBill.tax}</h2></td>
                    </tr>
                    <tr className="tabletitle">
                      <td />
                      <td />
                      <td className="Rate"><h2>Grand Total</h2></td>
                      <td className="payment"><h2><b>Rs. {selectedBill.totalAmount}</b></h2></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div id="legalcopy">
                <p className="legal">
                  <strong>{settings?.receiptFooter || "Thank you for your order!"}</strong>
                  <br />
                  {settings?.restaurantEmail || "help@HotelMamabhache.com"}
                  {settings?.gstNumber ? ` | GST: ${settings.gstNumber}` : ""}
                </p>
              </div>
            </div>
          </div>
          <div className="d-flex justify-content-end mt-3">
            <div style={{ marginRight: "auto" }}>{renderNextStatusButtons(selectedBill)}</div>
            <Button type="primary" onClick={handlePrint}>Print</Button>
          </div>
        </Modal>
      )}

      <Modal
        title="Table QR Codes"
        visible={qrModal}
        onCancel={() => setQrModal(false)}
        footer={false}
        width={900}
      >
        <Row gutter={[16, 16]}>
          {!tables.length && (
            <Col span={24}>
              <Card className="admin-empty-card">
                <EmptyState
                  icon={<QrcodeOutlined />}
                  title="No active tables for QR codes"
                  description="Activate or create a table first, then its QR code will be available here for download and sharing."
                  compact
                />
              </Card>
            </Col>
          )}
          {tables.map((table) => (
            <Col xs={24} sm={12} lg={8} key={table._id}>
              <div className="admin-qr-card">
                <h3>{table.name}</h3>
                <QRCodeCanvas id={`qr-${table._id}`} value={`${window.location.origin}/table/${table.slug}`} size={180} includeMargin />
                <p className="admin-qr-url">
                  {window.location.origin}/table/{table.slug}
                </p>
                <div className="admin-qr-actions">
                  <Button
                    onClick={async () => {
                      await navigator.clipboard.writeText(`${window.location.origin}/table/${table.slug}`);
                      message.success(`${table.name} link copied`);
                    }}
                  >
                    Copy Link
                  </Button>
                  <Button
                    onClick={() => {
                      const canvas = document.getElementById(`qr-${table._id}`);
                      const link = document.createElement("a");
                      link.href = canvas.toDataURL("image/png");
                      link.download = `${table.slug}-qr.png`;
                      link.click();
                    }}
                  >
                    Download
                  </Button>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Modal>
    </DefaultLayout>
  );
};

export default BillsPage;
