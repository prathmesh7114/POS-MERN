import React, { useEffect, useMemo, useState } from "react";
import DefaultLayout from "./../components/DefaultLayout";
import axios from "axios";
import { Button, Card, Col, Row } from "antd";
import ItemList from "./../components/ItemList";
import { useDispatch } from "react-redux";
import "../styles/AdminPages.css";
import EmptyState from "../components/EmptyState";
import { DASHBOARD_RANGES, filterBillsByRange, getRangeLabel } from "../utils/dateRanges";

const Homepage = () => {
  const [itemsData, setItemsData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [billsData, setBillsData] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);
  const [selectedRange, setSelectedRange] = useState(DASHBOARD_RANGES.TODAY);
  const dispatch = useDispatch();

  useEffect(() => {
    const getDashboardData = async () => {
      try {
        dispatch({ type: "SHOW_LOADING" });
        const [itemsResponse, categoriesResponse, billsResponse, tablesResponse, settingsResponse] = await Promise.all([
          axios.get("/api/items/get-item"),
          axios.get("/api/categories/get-categories"),
          axios.get("/api/bills/get-bills"),
          axios.get("/api/tables/get-tables"),
          axios.get("/api/settings/get-settings"),
        ]);

        setItemsData(itemsResponse.data);
        setCategories(categoriesResponse.data);
        setBillsData(billsResponse.data);
        setTables(tablesResponse.data);
        setSettings(settingsResponse.data);
        dispatch({ type: "HIDE_LOADING" });
      } catch (error) {
        dispatch({ type: "HIDE_LOADING" });
        console.log(error);
      }
    };

    getDashboardData();
  }, [dispatch]);

  const availableItems = useMemo(
    () => itemsData.filter((item) => item.isAvailable !== false),
    [itemsData]
  );

  const filteredItems = useMemo(
    () =>
      availableItems.filter(
        (item) => !selectedCategory || item.category === selectedCategory
      ),
    [availableItems, selectedCategory]
  );

  const rangeLabel = useMemo(() => getRangeLabel(selectedRange), [selectedRange]);

  const rangeBills = useMemo(
    () => filterBillsByRange(billsData, selectedRange),
    [billsData, selectedRange]
  );

  const todayRevenue = useMemo(
    () => rangeBills.reduce((total, bill) => total + Number(bill.totalAmount || 0), 0),
    [rangeBills]
  );

  const pendingOrders = useMemo(
    () => rangeBills.filter((bill) => bill.orderStatus !== "completed").length,
    [rangeBills]
  );

  const activeTables = useMemo(
    () => tables.filter((table) => table.isActive).length,
    [tables]
  );

  const paymentBreakdown = useMemo(() => {
    return rangeBills.reduce(
      (summary, bill) => {
        const total = Number(bill.totalAmount || 0);

        if (bill.paymentMode === "split") {
          summary.cash += Number(bill.paymentBreakdown?.cash || 0);
          summary.upi += Number(bill.paymentBreakdown?.upi || 0);
        } else if (bill.paymentMode === "cash") {
          summary.cash += total;
        } else if (bill.paymentMode === "upi") {
          summary.upi += total;
        }

        return summary;
      },
      { cash: 0, upi: 0 }
    );
  }, [rangeBills]);

  const sourceBreakdown = useMemo(
    () =>
      rangeBills.reduce(
        (summary, bill) => {
          if (bill.orderSource === "qr") {
            summary.qr += 1;
          } else {
            summary.admin += 1;
          }

          return summary;
        },
        { qr: 0, admin: 0 }
      ),
    [rangeBills]
  );

  const topSellingItems = useMemo(() => {
    const itemMap = new Map();

    rangeBills.forEach((bill) => {
      (bill.cartItems || []).forEach((item) => {
        const existing = itemMap.get(item.name) || {
          name: item.name,
          quantity: 0,
          revenue: 0,
        };

        existing.quantity += Number(item.quantity || 0);
        existing.revenue += Number(item.price || 0) * Number(item.quantity || 0);
        itemMap.set(item.name, existing);
      });
    });

    return Array.from(itemMap.values())
      .sort((a, b) => {
        if (b.quantity !== a.quantity) {
          return b.quantity - a.quantity;
        }

        return b.revenue - a.revenue;
      })
      .slice(0, 5);
  }, [rangeBills]);

  return (
    <DefaultLayout>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <div className="admin-page-kicker">Dashboard</div>
            <h1 className="admin-page-title">{settings?.restaurantName || "POS Dashboard"}</h1>
            <p className="admin-page-description">
              Keep an eye on today&apos;s revenue, live orders, active tables, and menu availability while managing the counter.
            </p>
          </div>
          <div className="admin-page-actions">
            {[DASHBOARD_RANGES.TODAY, DASHBOARD_RANGES.WEEK, DASHBOARD_RANGES.MONTH].map((rangeKey) => (
              <Button
                key={rangeKey}
                type={selectedRange === rangeKey ? "primary" : "default"}
                onClick={() => setSelectedRange(rangeKey)}
              >
                {getRangeLabel(rangeKey)}
              </Button>
            ))}
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">{rangeLabel} Revenue</div>
            <p className="admin-stat-value">Rs. {todayRevenue.toFixed(2)}</p>
            <p className="admin-stat-note">{rangeBills.length} bills in range</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Pending Orders</div>
            <p className="admin-stat-value">{pendingOrders}</p>
            <p className="admin-stat-note">{rangeLabel} service queue</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Active Tables</div>
            <p className="admin-stat-value">{activeTables}</p>
            <p className="admin-stat-note">Ready for QR ordering</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Available Items</div>
            <p className="admin-stat-value">{availableItems.length}</p>
            <p className="admin-stat-note">Visible for ordering</p>
          </div>
        </div>

        <div className="admin-insights-grid">
          <Card className="admin-insight-card" title={`${rangeLabel} Payment Mix`}>
            <div className="admin-insight-list">
              <div className="admin-insight-row">
                <span>Cash Collected</span>
                <strong>Rs. {paymentBreakdown.cash.toFixed(2)}</strong>
              </div>
              <div className="admin-insight-row">
                <span>UPI Collected</span>
                <strong>Rs. {paymentBreakdown.upi.toFixed(2)}</strong>
              </div>
              <div className="admin-insight-row">
                <span>Average Bill</span>
                <strong>Rs. {rangeBills.length ? (todayRevenue / rangeBills.length).toFixed(2) : "0.00"}</strong>
              </div>
            </div>
          </Card>

          <Card className="admin-insight-card" title={`${rangeLabel} Order Sources`}>
            <div className="admin-insight-list">
              <div className="admin-insight-row">
                <span>QR Orders</span>
                <strong>{sourceBreakdown.qr}</strong>
              </div>
              <div className="admin-insight-row">
                <span>Counter Orders</span>
                <strong>{sourceBreakdown.admin}</strong>
              </div>
              <div className="admin-insight-row">
                <span>Completion Rate</span>
                <strong>
                  {rangeBills.length
                    ? `${Math.round(
                        (rangeBills.filter((bill) => bill.orderStatus === "completed").length / rangeBills.length) *
                          100
                      )}%`
                    : "0%"}
                </strong>
              </div>
            </div>
          </Card>

          <Card className="admin-insight-card" title={`Top Selling Dishes ${rangeLabel}`}>
            {!topSellingItems.length ? (
              <EmptyState
                title={`No sales in ${rangeLabel.toLowerCase()}`}
                description="Once orders come in for the selected range, your top selling dishes will show up here."
                compact
              />
            ) : (
              <div className="admin-insight-list">
                {topSellingItems.map((item, index) => (
                  <div className="admin-insight-row" key={item.name}>
                    <span>
                      {index + 1}. {item.name}
                    </span>
                    <strong>{item.quantity} sold</strong>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="admin-surface" style={{ padding: 20 }}>
          <div className="d-flex" style={{ gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
            <div
              className={`d-flex category ${!selectedCategory ? "category-active" : ""}`}
              onClick={() => setSelectedCategory(null)}
            >
              <h4>All</h4>
            </div>
            {categories.map((category) => (
              <div
                key={category._id}
                className={`d-flex category ${selectedCategory === category.name ? "category-active" : ""}`}
                onClick={() => setSelectedCategory(category.name)}
              >
                <h4>{category.name}</h4>
                <img src={category.imageUrl} alt={category.name} height="40" width="60" />
              </div>
            ))}
          </div>

          {!filteredItems.length ? (
            <Card className="admin-empty-card">
              <EmptyState
                title="No available dishes here"
                description="This category does not have any available items right now. Try another section or update item availability."
              />
            </Card>
          ) : (
            <Row>
              {filteredItems.map((item) => (
                <Col xs={24} lg={6} md={12} sm={12} key={item._id}>
                  <ItemList item={item} />
                </Col>
              ))}
            </Row>
          )}
        </div>
      </div>
    </DefaultLayout>
  );
};

export default Homepage;
