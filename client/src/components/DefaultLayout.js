import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Button, Drawer, Layout, Menu } from "antd";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CopyOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  NotificationOutlined,
  QrcodeOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import axios from "axios";
import "../styles/DefaultLayout.css";
import Spinner from "./Spinner";

const { Header, Sider, Content } = Layout;

const DefaultLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, loading } = useSelector((state) => state.rootReducer);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 992);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    localStorage.setItem("cartItems", JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 992);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const getSettings = async () => {
      try {
        const { data } = await axios.get("/api/settings/get-settings");
        setSettings(data);
      } catch (error) {
        console.log(error);
      }
    };

    getSettings();
  }, []);

  const menuItems = useMemo(
    () => [
      { key: "/", icon: <HomeOutlined />, label: <Link to="/">Home</Link> },
      { key: "/bills", icon: <CopyOutlined />, label: <Link to="/bills">Bills</Link> },
      { key: "/items", icon: <UnorderedListOutlined />, label: <Link to="/items">Items</Link> },
      { key: "/customers", icon: <UserOutlined />, label: <Link to="/customers">Customers</Link> },
      {
        key: "/live-orders",
        icon: <NotificationOutlined />,
        label: <Link to="/live-orders">Live Orders</Link>,
      },
      { key: "/tables", icon: <QrcodeOutlined />, label: <Link to="/tables">Tables</Link> },
      { key: "/settings", icon: <SettingOutlined />, label: <Link to="/settings">Settings</Link> },
      {
        key: "/logout",
        icon: <LogoutOutlined />,
        label: "Logout",
        onClick: () => {
          localStorage.removeItem("auth");
          navigate("/login");
        },
      },
    ],
    [navigate]
  );

  const renderMenu = () => (
    <Menu
      className="admin-menu"
      theme="dark"
      mode="inline"
      selectedKeys={[location.pathname]}
      items={menuItems}
      onClick={() => {
        if (isMobile) {
          setDrawerOpen(false);
        }
      }}
    />
  );

  return (
    <Layout className="admin-layout-shell">
      {loading && <Spinner />}

      {!isMobile && (
        <Sider className="admin-sider" trigger={null} collapsible collapsed={collapsed}>
          <div className="admin-logo">
            <div className="admin-logo-badge">POS</div>
            {!collapsed && (
              <>
                <h1 className="admin-logo-title">POS Control</h1>
                <p className="admin-logo-subtitle">Orders, tables, bills and customers</p>
              </>
            )}
          </div>
          {renderMenu()}
        </Sider>
      )}

      {isMobile && (
        <Drawer
          className="admin-mobile-drawer"
          placement="left"
          visible={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          closable={false}
          bodyStyle={{ padding: 0 }}
        >
          <div className="admin-logo admin-logo-mobile">
            <div className="admin-logo-badge">POS</div>
            <h1 className="admin-logo-title">POS Control</h1>
            <p className="admin-logo-subtitle">Orders, tables, bills and customers</p>
          </div>
          {renderMenu()}
        </Drawer>
      )}

      <Layout className="site-layout admin-site-layout">
        <Header className="site-layout-background admin-header" style={{ padding: 0 }}>
          {React.createElement(
            isMobile ? MenuUnfoldOutlined : collapsed ? MenuUnfoldOutlined : MenuFoldOutlined,
            {
              className: "admin-trigger",
              onClick: () => {
                if (isMobile) {
                  setDrawerOpen(true);
                  return;
                }

                setCollapsed(!collapsed);
              },
            }
          )}

          <div className="admin-header-title">
            <h2>{settings?.restaurantName || "HOTEL MAMA BHACHE"}</h2>
            <p>
              {settings?.restaurantAddress ||
                "Track QR orders, manage tables, and keep the counter running smoothly."}
            </p>
          </div>

          <Button className="cart-item" type="text" onClick={() => navigate("/cart")}>
            <p>{cartItems.length}</p>
            <ShoppingCartOutlined />
          </Button>
        </Header>
        <Content
          className="site-layout-background admin-content"
          style={{
            margin: "24px 16px",
            minHeight: 280,
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default DefaultLayout;
