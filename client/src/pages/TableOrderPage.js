import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  Col,
  Form,
  Input,
  Result,
  Modal,
  Row,
  Select,
  Skeleton,
  message,
} from "antd";
import { CoffeeOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import EmptyState from "../components/EmptyState";
import "../styles/TableOrderPage.css";
import { renderOrderStatusBadge } from "../utils/orderStatus";
import { clearTrackedOrder, getTrackedOrder, setTrackedOrder } from "../utils/tableOrderTracking";

const TableOrderPage = () => {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const [checkoutForm] = Form.useForm();
  const [tableData, setTableData] = useState(null);
  const [tableLoading, setTableLoading] = useState(true);
  const [itemsData, setItemsData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [cartItems, setCartItems] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMode, setPaymentMode] = useState("cash");
  const [taxRate, setTaxRate] = useState(18);
  const [trackedOrder, setTrackedOrderState] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  const syncTrackedOrder = (nextOrder) => {
    setTrackedOrderState(nextOrder);

    if (nextOrder) {
      setTrackedOrder(tableId, nextOrder);
      return;
    }

    clearTrackedOrder(tableId);
  };

  useEffect(() => {
    const getInitialData = async () => {
      try {
        const [tableResponse, itemsResponse, categoriesResponse, settingsResponse] = await Promise.all([
          axios.get(`/api/tables/public/${tableId}`),
          axios.get("/api/items/get-item"),
          axios.get("/api/categories/get-categories"),
          axios.get("/api/settings/get-settings"),
        ]);
        setTableData(tableResponse.data);
        setItemsData(itemsResponse.data);
        setCategories(categoriesResponse.data);
        setTaxRate(Number(settingsResponse.data?.taxRate ?? 18));
      } catch (error) {
        setTableData(null);
        message.error(error?.response?.data?.message || "Unable to load table menu");
        console.log(error);
      } finally {
        setTableLoading(false);
      }
    };

    getInitialData();
  }, [tableId]);

  useEffect(() => {
    const storedOrder = getTrackedOrder(tableId);
    if (storedOrder) {
      setTrackedOrderState(storedOrder);
    }
  }, [tableId]);

  useEffect(() => {
    if (!trackedOrder?._id) {
      return undefined;
    }

    const fetchTrackedOrder = async ({ silent = false } = {}) => {
      try {
        if (!silent) {
          setTrackingLoading(true);
        }

        const { data } = await axios.get(`/api/bills/track/${trackedOrder._id}`, {
          params: { tableSlug: tableData?.slug || tableId },
        });

        syncTrackedOrder(data);
      } catch (error) {
        console.log(error);
      } finally {
        if (!silent) {
          setTrackingLoading(false);
        }
      }
    };

    fetchTrackedOrder();
    const interval = setInterval(() => fetchTrackedOrder({ silent: true }), 10000);

    return () => clearInterval(interval);
  }, [tableData?.slug, tableId, trackedOrder?._id]);

  const filteredItems = useMemo(
    () =>
      itemsData.filter(
        (item) =>
          item.isAvailable !== false &&
          (!selectedCategory || item.category === selectedCategory) &&
          item.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [itemsData, searchTerm, selectedCategory]
  );

  const subTotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) => total + Number(item.price) * Number(item.quantity),
        0
      ),
    [cartItems]
  );

  const tax = useMemo(() => Number(((subTotal / 100) * taxRate).toFixed(2)), [subTotal, taxRate]);
  const totalAmount = useMemo(() => Number(subTotal) + tax, [subTotal, tax]);
  const mobileOrderPreview = useMemo(() => {
    if (!cartItems.length) {
      return "No items selected";
    }

    const itemNames = cartItems.map((item) => item.name);
    const preview = itemNames.slice(0, 2).join(", ");

    if (itemNames.length > 2) {
      return `${preview} +${itemNames.length - 2} more`;
    }

    return preview;
  }, [cartItems]);

  const addToCart = (item) => {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (cartItem) => cartItem._id === item._id
      );

      if (existingItem) {
        return currentItems.map((cartItem) =>
          cartItem._id === item._id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [...currentItems, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId, nextQuantity) => {
    if (nextQuantity <= 0) {
      setCartItems((currentItems) =>
        currentItems.filter((item) => item._id !== itemId)
      );
      return;
    }

    setCartItems((currentItems) =>
      currentItems.map((item) =>
        item._id === itemId ? { ...item, quantity: nextQuantity } : item
      )
    );
  };

  const handleSubmit = async (values) => {
    if (!cartItems.length) {
      message.warning("Please add at least one item");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await axios.post("/api/bills/add-bills", {
        ...values,
        cartItems,
        subTotal,
        tax,
        totalAmount,
        tableId: tableData?._id,
        tableNumber: tableData?.name || tableId,
        tableSlug: tableData?.slug || tableId,
        orderSource: "qr",
        orderStatus: "new",
        paymentBreakdown:
          values.paymentMode === "split"
            ? {
                cash: Number(values.cashAmount || 0),
                upi: Number(values.upiAmount || 0),
              }
            : undefined,
      });

      message.success(`Order placed for ${tableData?.name || tableId}`);
      syncTrackedOrder(data.bill);
      setCartItems([]);
      setCheckoutOpen(false);
      checkoutForm.resetFields();
      navigate(`/table/${tableId}`, { replace: true });
    } catch (error) {
      message.error("Unable to place your order");
      console.log(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="table-order-page">
      <div className="table-order-shell">
        {tableLoading && <Skeleton active paragraph={{ rows: 6 }} />}

        {!tableLoading && !tableData && (
          <Result
            status="404"
            title="Table Not Found"
            subTitle="This QR code is inactive or does not belong to a valid table."
          />
        )}

        {!tableLoading && tableData && (
          <>
        {trackedOrder && (
          <Card className="table-order-tracker-card">
            <div className="table-order-tracker-head">
              <div>
                <div className="table-order-tracker-kicker">Latest Table Order</div>
                <h2 className="table-order-tracker-title">
                  {trackedOrder.billNumber || `Order ${String(trackedOrder._id).slice(-6)}`}
                </h2>
                <p className="table-order-tracker-note">
                  {trackingLoading ? "Refreshing order status..." : "Follow the kitchen progress from your table."}
                </p>
              </div>
              <div className="table-order-tracker-badge">
                {renderOrderStatusBadge(trackedOrder.orderStatus, { newLabel: "Just Placed" })}
              </div>
            </div>

            <div className="table-order-tracker-grid">
              <div className="table-order-tracker-metric">
                <span>Customer</span>
                <strong>{trackedOrder.customerName}</strong>
              </div>
              <div className="table-order-tracker-metric">
                <span>Total</span>
                <strong>Rs. {trackedOrder.totalAmount}</strong>
              </div>
              <div className="table-order-tracker-metric">
                <span>Placed</span>
                <strong>{new Date(trackedOrder.date || trackedOrder.createdAt).toLocaleTimeString()}</strong>
              </div>
            </div>

            <div className="table-order-tracker-items">
              {(trackedOrder.cartItems || []).map((item) => (
                <div key={`${trackedOrder._id}-${item._id || item.name}`} className="table-order-tracker-item">
                  <span>{item.name}</span>
                  <strong>x {item.quantity}</strong>
                </div>
              ))}
            </div>
          </Card>
        )}

        <section className="table-order-hero">
          <div className="table-order-hero-grid">
            <div>
              <div className="table-order-eyebrow">Scan To Order</div>
              <h1 className="table-order-title">{tableData.name}</h1>
              <p className="table-order-subtitle">
                {tableData.description || "Browse the menu, add items, and place your order directly from your table."}
              </p>
            </div>
            <div className="table-order-hero-panel">
              <div className="table-order-hero-stat">
                <div className="table-order-hero-stat-label">Items</div>
                <p className="table-order-hero-stat-value">{itemsData.length} Dishes</p>
              </div>
              <div className="table-order-hero-stat">
                <div className="table-order-hero-stat-label">Categories</div>
                <p className="table-order-hero-stat-value">{categories.length} Sections</p>
              </div>
              <div className="table-order-hero-stat">
                <div className="table-order-hero-stat-label">Order Total</div>
                <p className="table-order-hero-stat-value">Rs. {totalAmount}</p>
              </div>
            </div>
          </div>
        </section>

        <Row gutter={[20, 20]} className="table-order-content">
          <Col xs={24} lg={16}>
            <section className="table-order-main">
            <div className="table-order-section-head">
              <div>
                <h2 className="table-order-section-title">Menu</h2>
                <p className="table-order-section-note">Pick your favorites and send them straight to the kitchen.</p>
              </div>
            </div>

            <div className="table-order-controls-sticky">
              <div className="table-order-search-wrap">
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search dishes"
                  size="large"
                  className="table-order-search"
                  allowClear
                />
              </div>

              <div className="table-order-filter-bar">
                <Button
                  className={!selectedCategory ? "table-order-filter table-order-filter-active" : "table-order-filter"}
                  onClick={() => setSelectedCategory(null)}
                >
                  All
                </Button>
                {categories.map((category) => (
                  <Button
                    key={category._id}
                    className={
                      selectedCategory === category.name
                        ? "table-order-filter table-order-filter-active"
                        : "table-order-filter"
                    }
                    onClick={() => setSelectedCategory(category.name)}
                  >
                    {category.name}
                  </Button>
                ))}
              </div>
            </div>

            <Row gutter={[16, 16]}>
              {filteredItems.map((item) => (
                <Col xs={24} md={12} xl={8} key={item._id}>
                  <Card
                    className="table-order-item-card"
                    hoverable
                    cover={
                      <img
                        alt={item.name}
                        src={item.image}
                        className="table-order-item-image"
                      />
                    }
                  >
                    <div className="table-order-item-category">{item.category}</div>
                    <h3 className="table-order-item-title">{item.name}</h3>
                    <div className="table-order-item-meta">
                      <div>
                        <p className="table-order-item-price">Rs. {item.price}</p>
                      </div>
                      <Button className="table-order-item-action" type="primary" onClick={() => addToCart(item)}>
                        Add
                      </Button>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>

            {!filteredItems.length && (
              <div className="table-order-empty">
                <EmptyState
                  icon={<CoffeeOutlined />}
                  title="Nothing to show in this section"
                  description="Try another category or search for a different dish to keep your order moving."
                  compact
                />
              </div>
            )}
            </section>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              className="table-order-summary-card"
              title={
                <div className="table-order-summary-title">
                  <span>Your Order</span>
                  <Badge count={cartItems.length} />
                </div>
              }
            >
              {!cartItems.length && (
                <EmptyState
                  icon={<ShoppingCartOutlined />}
                  title="Your cart is empty"
                  description="Tap Add on any dish and your order summary will appear here."
                  compact
                />
              )}

              <div className="table-order-summary-list">
                {cartItems.map((item) => (
                  <div className="table-order-summary-item" key={item._id}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>Rs. {item.price}</p>
                    </div>
                    <div className="table-order-quantity">
                      <Button onClick={() => updateQuantity(item._id, item.quantity - 1)}>
                        -
                      </Button>
                      <span className="table-order-quantity-value">{item.quantity}</span>
                      <Button onClick={() => updateQuantity(item._id, item.quantity + 1)}>
                        +
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="table-order-summary-totals">
                <div className="table-order-summary-line">
                  <span>Subtotal</span>
                  <span>Rs. {subTotal}</span>
                </div>
                <div className="table-order-summary-line">
                  <span>Tax</span>
                  <span>Rs. {tax}</span>
                </div>
                <div className="table-order-summary-grand">
                  <span>Total</span>
                  <span>Rs. {totalAmount}</span>
                </div>
          <Button
            className="table-order-submit"
            type="primary"
            block
            disabled={!cartItems.length}
            style={{
              minHeight: 48,
              border: "none",
              borderRadius: 14,
              color: !cartItems.length ? "#7b3d2d" : "#fff8f2",
              background: !cartItems.length
                ? "linear-gradient(135deg, #ead1c6, #ddb9ab)"
                : "linear-gradient(135deg, #b6462f, #8f3320)",
              boxShadow: !cartItems.length ? "none" : "0 14px 24px rgba(182, 70, 47, 0.22)",
              opacity: 1,
            }}
            onClick={() => setCheckoutOpen(true)}
          >
            Place Order
          </Button>
              </div>
            </Card>
          </Col>
        </Row>
        </>
        )}
      </div>

      {tableData && (
      <>
      <Modal
        className="table-order-modal"
        title={`Place Order For ${tableData?.name || tableId}`}
        visible={checkoutOpen}
        onCancel={() => {
          setCheckoutOpen(false);
          setSubmitting(false);
        }}
        footer={false}
      >
        <Form
          form={checkoutForm}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ paymentMode: "cash", countryCode: "+91" }}
        >
          <Form.Item
            name="customerName"
            label="Customer Name"
            rules={[{ required: true, message: "Please enter your name" }]}
          >
            <Input />
          </Form.Item>

          <Form.Item label="Contact Number">
            <Input.Group compact>
              <Form.Item name="countryCode" noStyle>
                <Select style={{ width: 110 }}>
                  <Select.Option value="+91">+91</Select.Option>
                  <Select.Option value="+1">+1</Select.Option>
                  <Select.Option value="+44">+44</Select.Option>
                  <Select.Option value="+61">+61</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item
                name="customerNumber"
                noStyle
                rules={[
                  { required: true, message: "Please enter your mobile number" },
                  { pattern: /^[0-9]{10}$/, message: "Mobile number must be 10 digits" },
                ]}
              >
                <Input
                  maxLength={10}
                  style={{ width: "calc(100% - 110px)" }}
                  placeholder="10-digit mobile number"
                />
              </Form.Item>
            </Input.Group>
          </Form.Item>

          <Form.Item
            name="paymentMode"
            label="Payment Method"
            rules={[{ required: true, message: "Please select a payment method" }]}
          >
            <Select onChange={(value) => setPaymentMode(value)}>
              <Select.Option value="cash">Cash</Select.Option>
              <Select.Option value="upi">BHIM UPI</Select.Option>
              <Select.Option value="split">Cash + UPI</Select.Option>
            </Select>
          </Form.Item>

          {paymentMode === "split" && (
            <>
              <Form.Item
                name="cashAmount"
                label="Cash Amount"
                rules={[{ required: true, message: "Please enter cash amount" }]}
              >
                <Input type="number" min="0" step="0.01" />
              </Form.Item>
              <Form.Item
                name="upiAmount"
                label="UPI Amount"
                rules={[{ required: true, message: "Please enter UPI amount" }]}
              >
                <Input type="number" min="0" step="0.01" />
              </Form.Item>
            </>
          )}

          <div className="table-order-modal-summary">
            <p style={{ marginBottom: 4 }}>Table: {tableData?.name || tableId}</p>
            <p style={{ marginBottom: 4 }}>Subtotal: Rs. {subTotal}</p>
            <p style={{ marginBottom: 4 }}>Tax ({taxRate}%): Rs. {tax}</p>
            <strong>Total: Rs. {totalAmount}</strong>
          </div>

          <div className="table-order-modal-action-bar">
            <p className="table-order-modal-action-note">Tap below to send this order to the kitchen.</p>
            <button
              type="button"
              className="table-order-native-submit"
              disabled={submitting}
              onClick={() => checkoutForm.submit()}
              style={{
                width: "100%",
                minHeight: 54,
                padding: "0 18px",
                border: "2px solid #7a2d1d",
                borderRadius: 14,
                background: submitting ? "#ddb9ab" : "#8f3320",
                color: submitting ? "#6f2819" : "#ffffff",
                fontSize: "1rem",
                fontWeight: 700,
                boxShadow: submitting ? "none" : "0 14px 24px rgba(182, 70, 47, 0.22)",
                cursor: submitting ? "not-allowed" : "pointer",
                opacity: 1,
              }}
            >
              {submitting ? "Submitting..." : "Confirm Order"}
            </button>
          </div>
        </Form>
      </Modal>
      <div className="table-order-mobile-bar">
        <div className="table-order-mobile-copy">
          <div className="table-order-mobile-topline">
            <p className="table-order-mobile-label">Your Order</p>
            <span className="table-order-mobile-pill">{cartItems.length} items</span>
          </div>
          <p className="table-order-mobile-items">{mobileOrderPreview}</p>
          <div className="table-order-mobile-total-row">
            <span className="table-order-mobile-total-label">Total</span>
            <strong>Rs. {totalAmount}</strong>
          </div>
        </div>
        <Button
          className="table-order-submit"
          type="primary"
          disabled={!cartItems.length}
          style={{
            minHeight: 42,
            border: "none",
            borderRadius: 14,
            color: !cartItems.length ? "#7b3d2d" : "#fff8f2",
            background: !cartItems.length
              ? "linear-gradient(135deg, #ead1c6, #ddb9ab)"
              : "linear-gradient(135deg, #b6462f, #8f3320)",
            boxShadow: !cartItems.length ? "none" : "0 14px 24px rgba(182, 70, 47, 0.22)",
            opacity: 1,
          }}
          onClick={() => setCheckoutOpen(true)}
        >
          Checkout
        </Button>
      </div>
      </>
      )}
    </div>
  );
};

export default TableOrderPage;
