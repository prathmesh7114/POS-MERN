import React, { useMemo, useState,useEffect } from 'react'
import DefaultLayout from '../components/DefaultLayout'
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { Button, Input, Select, Space, Table, Tag, message } from 'antd';
import "../styles/AdminPages.css";
import { ORDER_STATUSES, getNextOrderStatuses, renderOrderStatusBadge } from "../utils/orderStatus";

const CustomerPage = () => {
  const [billsData,setBillsData] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    source: "",
    status: "",
  });
  const dispatch = useDispatch();

  const getAllBills = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        dispatch({
          type: "SHOW_LOADING"
        });
      }
     const { data } = await axios.get("/api/bills/get-bills");
     setBillsData(data);
     if (!silent) {
      dispatch({type: "HIDE_LOADING"});
     }
    // console.log(data);
    } catch (error) {
      if (!silent) {
        dispatch({type: "HIDE_LOADING"});
      }
      console.log(error);
    }
  };
   //useEffect
   useEffect(() => {  
    getAllBills();
    const interval = setInterval(() => {
      getAllBills({ silent: true });
    }, 10000);
    return () => clearInterval(interval);
    //eslint-disable-next-line
  },[]);

  const filteredBills = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase();

    return billsData
      .filter((bill) => {
        const contactNumber = `${bill.countryCode || ""} ${bill.customerNumber || ""}`.trim();
        const matchesSearch =
          !searchTerm ||
          bill.customerName?.toLowerCase().includes(searchTerm) ||
          contactNumber.toLowerCase().includes(searchTerm) ||
          bill.billNumber?.toLowerCase().includes(searchTerm) ||
          bill.tableNumber?.toLowerCase().includes(searchTerm);
        const matchesSource = !filters.source || bill.orderSource === filters.source;
        const matchesStatus = !filters.status || bill.orderStatus === filters.status;

        return matchesSearch && matchesSource && matchesStatus;
      })
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
  }, [billsData, filters]);

  const resetFilters = () => {
    setFilters({
      search: "",
      source: "",
      status: "",
    });
  };

  const handleStatusUpdate = async (record, orderStatus) => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      await axios.put(`/api/bills/update-status/${record._id}`, { orderStatus });
      message.success(`Order moved to ${orderStatus}`);
      await getAllBills({ silent: true });
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error(error?.response?.data?.message || "Unable to update order status");
      console.log(error);
    }
  };

  const renderStatusActions = (record) => {
    const nextStatuses = getNextOrderStatuses(record.orderStatus);

    if (!nextStatuses.length) {
      return <span>-</span>;
    }

    return (
      <Space wrap>
        {nextStatuses.map((status) => (
          <Button
            key={status}
            size="small"
            onClick={() => handleStatusUpdate(record, status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Button>
        ))}
      </Space>
    );
  };

  const columns = [
    {
      title:'Bill No',
      dataIndex:'billNumber',
      render: (value, record) => value || String(record._id).slice(-8),
    },
    {title:'Customer Name', dataIndex:'customerName',},
    {
      title:'Contact No',
      render: (_, record) => `${record.countryCode || ""} ${record.customerNumber || ""}`.trim(),
    },
    {
      title:'Table',
      dataIndex:'tableNumber',
      render: (value) => value || "-",
    },
    {
      title:'Source',
      dataIndex:'orderSource',
      render: (value) => (value === "qr" ? <Tag color="blue">QR Order</Tag> : <Tag>Admin POS</Tag>),
    },
    {
      title:'Status',
      dataIndex:'orderStatus',
      render: (value) => renderOrderStatusBadge(value),
    },
    {
      title:'Placed At',
      dataIndex:'createdAt',
      render: (value, record) => new Date(value || record.date).toLocaleString(),
    },
    {
      title:'Actions',
      render: (_, record) => renderStatusActions(record),
    }

    
    
];
  return (
    <DefaultLayout>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <div className="admin-page-kicker">Customer Feed</div>
            <h1 className="admin-page-title">Customer Orders</h1>
            <p className="admin-page-description">A quick view of customer-related order activity, including table source and live service status.</p>
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-label">Customers</div>
            <p className="admin-stat-value">{filteredBills.length}</p>
            <p className="admin-stat-note">Matching order records</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">QR Orders</div>
            <p className="admin-stat-value">{billsData.filter((bill) => bill.orderSource === "qr").length}</p>
            <p className="admin-stat-note">From table scans</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Preparing</div>
            <p className="admin-stat-value">{billsData.filter((bill) => bill.orderStatus === "preparing").length}</p>
            <p className="admin-stat-note">Need kitchen attention</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Completed</div>
            <p className="admin-stat-value">{billsData.filter((bill) => bill.orderStatus === "completed").length}</p>
            <p className="admin-stat-note">Already finished</p>
          </div>
        </div>

        <div className="admin-surface">
          <div className="admin-page-actions" style={{ marginBottom: 16 }}>
            <Input.Search
              allowClear
              placeholder="Search name, phone, bill, or table"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              style={{ maxWidth: 340 }}
            />
            <Select
              allowClear
              placeholder="Filter by source"
              value={filters.source || undefined}
              onChange={(value) => setFilters((current) => ({ ...current, source: value || "" }))}
              style={{ width: 180 }}
            >
              <Select.Option value="qr">QR Order</Select.Option>
              <Select.Option value="admin">Admin POS</Select.Option>
            </Select>
            <Select
              allowClear
              placeholder="Filter by status"
              value={filters.status || undefined}
              onChange={(value) => setFilters((current) => ({ ...current, status: value || "" }))}
              style={{ width: 180 }}
            >
              {ORDER_STATUSES.map((status) => (
                <Select.Option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Select.Option>
              ))}
            </Select>
            <Button onClick={resetFilters}>Reset</Button>
          </div>

          <Table
            columns = {columns}
            dataSource = {filteredBills}
            bordered
            rowKey="_id"
            pagination={{ pageSize: 10, showSizeChanger: true }}
          />
        </div>
      </div>
    </DefaultLayout>
  )
}

export default CustomerPage
