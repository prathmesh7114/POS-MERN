import React, { useEffect, useMemo, useState } from "react";
import DefaultLayout from "../components/DefaultLayout";
import { useDispatch } from "react-redux";
import axios from "axios";
import { Button, Card, List, Tag, message } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import "../styles/AdminPages.css";
import { getNextOrderStatuses, renderOrderStatusBadge } from "../utils/orderStatus";
import EmptyState from "../components/EmptyState";

const LiveOrdersPage = () => {
  const dispatch = useDispatch();
  const [billsData, setBillsData] = useState([]);

  const liveOrders = useMemo(
    () =>
      billsData.filter(
        (bill) => bill.orderSource === "qr" && bill.orderStatus !== "completed"
      ),
    [billsData]
  );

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
            message.info(`${newQrOrders.length} new live order received`);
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

  useEffect(() => {
    getAllBills();
    const interval = setInterval(() => {
      getAllBills({ silent: true });
    }, 10000);

    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, []);

  const handleStatusUpdate = async (record, orderStatus) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.put(`/api/bills/update-status/${record._id}`, { orderStatus });
      message.success(`Order moved to ${orderStatus}`);
      await getAllBills();
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Unable to update order status");
      console.log(error);
    }
  };

  const renderStatusBadge = (value) => {
    return renderOrderStatusBadge(value);
  };

  const renderNextStatusButtons = (record) => {
    const nextStatuses = getNextOrderStatuses(record.orderStatus);

    if (!nextStatuses.length) {
      return <Tag color="green">Done</Tag>;
    }

    return (
      <div className="d-flex" style={{ gap: 8, flexWrap: "wrap" }}>
        {nextStatuses.map((status) => (
          <Button
            key={status}
            size="small"
            type={status === "completed" ? "default" : "primary"}
            onClick={() => handleStatusUpdate(record, status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Button>
        ))}
      </div>
    );
  };

  return (
    <DefaultLayout>
      <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <div className="admin-page-kicker">Service Desk</div>
          <h1 className="admin-page-title">Live Orders</h1>
          <p className="admin-page-description">
            Focus only on active QR orders. Completed orders stay out of the way so the kitchen and counter can move faster.
          </p>
        </div>
        <div className="admin-page-actions">
          <Button icon={<ReloadOutlined />} onClick={() => getAllBills()}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Live Orders</div>
          <p className="admin-stat-value">{liveOrders.length}</p>
          <p className="admin-stat-note">Not completed yet</p>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">New</div>
          <p className="admin-stat-value">{liveOrders.filter((order) => order.orderStatus === "new").length}</p>
          <p className="admin-stat-note">Need quick attention</p>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Preparing</div>
          <p className="admin-stat-value">{liveOrders.filter((order) => order.orderStatus === "preparing").length}</p>
          <p className="admin-stat-note">In kitchen right now</p>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Served</div>
          <p className="admin-stat-value">{liveOrders.filter((order) => order.orderStatus === "served").length}</p>
          <p className="admin-stat-note">Ready to close out</p>
        </div>
      </div>

      {!liveOrders.length && (
        <Card className="admin-empty-card">
          <EmptyState
            title="No active QR orders"
            description="New table orders will appear here automatically so the kitchen and counter can react quickly."
          />
        </Card>
      )}

      {!!liveOrders.length && (
        <List
          className="admin-card-grid"
          grid={{ gutter: 16, xs: 1, sm: 1, md: 2, lg: 2, xl: 3 }}
          dataSource={liveOrders}
          renderItem={(order) => (
            <List.Item>
              <Card
                title={
                  <div className="d-flex justify-content-between align-items-center" style={{ gap: 12 }}>
                    <span>{order.customerName}</span>
                    {renderStatusBadge(order.orderStatus)}
                  </div>
                }
              >
                <p style={{ marginBottom: 8 }}>
                  <strong>Table:</strong> {order.tableNumber || "-"}
                </p>
                <p style={{ marginBottom: 8 }}>
                  <strong>Contact:</strong> {`${order.countryCode || ""} ${order.customerNumber || ""}`.trim()}
                </p>
                <p style={{ marginBottom: 8 }}>
                  <strong>Payment:</strong> {order.paymentMode}
                </p>
                <p style={{ marginBottom: 8 }}>
                  <strong>Total:</strong> Rs. {order.totalAmount}
                </p>
                <p style={{ marginBottom: 12 }}>
                  <strong>Placed:</strong> {new Date(order.date || order.createdAt).toLocaleString()}
                </p>

                <div style={{ marginBottom: 12 }}>
                  <strong>Items</strong>
                  <List
                    size="small"
                    dataSource={order.cartItems}
                    renderItem={(item) => (
                      <List.Item>
                        {item.name} x {item.quantity}
                      </List.Item>
                    )}
                  />
                </div>

                {renderNextStatusButtons(order)}
              </Card>
            </List.Item>
          )}
        />
      )}
      </div>
    </DefaultLayout>
  );
};

export default LiveOrdersPage;
