import React, { useEffect, useMemo, useState } from "react";
import DefaultLayout from "../components/DefaultLayout";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { DeleteOutlined, MinusCircleOutlined, PlusCircleOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Table,
  message,
} from "antd";
import EmptyState from "../components/EmptyState";

const CartPage = () => {
  const [billPopup, setBillPopup] = useState(false);
  const [paymentMode, setPaymentMode] = useState("cash");
  const [taxRate, setTaxRate] = useState(18);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cartItems } = useSelector((state) => state.rootReducer);

  useEffect(() => {
    const getSettings = async () => {
      try {
        const { data } = await axios.get("/api/settings/get-settings");
        setTaxRate(Number(data?.taxRate ?? 18));
      } catch (error) {
        console.log(error);
      }
    };

    getSettings();
  }, []);

  const handleIncreament = (record) => {
    dispatch({
      type: "UPDATE_CART",
      payload: { ...record, quantity: record.quantity + 1 },
    });
  };

  const handleDecreament = (record) => {
    if (record.quantity !== 1) {
      dispatch({
        type: "UPDATE_CART",
        payload: { ...record, quantity: record.quantity - 1 },
      });
    }
  };

  const subTotal = useMemo(
    () => cartItems.reduce((total, item) => total + item.price * item.quantity, 0),
    [cartItems]
  );
  const tax = useMemo(() => Number(((subTotal / 100) * taxRate).toFixed(2)), [subTotal, taxRate]);
  const totalAmount = useMemo(() => Number((subTotal + tax).toFixed(2)), [subTotal, tax]);

  const columns = [
    { title: "Name", dataIndex: "name" },
    {
      title: "Image",
      dataIndex: "image",
      render: (image, record) => <img src={image} alt={record.name} height="60" width="60" />,
    },
    { title: "Price", dataIndex: "price" },
    {
      title: "Quantity",
      dataIndex: "_id",
      render: (_, record) => (
        <div>
          <MinusCircleOutlined className="mx-3" style={{ cursor: "pointer" }} onClick={() => handleDecreament(record)} />
          <b>{record.quantity}</b>
          <PlusCircleOutlined className="mx-3" style={{ cursor: "pointer" }} onClick={() => handleIncreament(record)} />
        </div>
      ),
    },
    {
      title: "Actions",
      dataIndex: "_id",
      render: (_, record) => (
        <DeleteOutlined
          style={{ cursor: "pointer" }}
          onClick={() =>
            dispatch({
              type: "DELETE_FROM_CART",
              payload: record,
            })
          }
        />
      ),
    },
  ];

  const handleSubmit = async (value) => {
    try {
      const authData = JSON.parse(localStorage.getItem("auth"));

      await axios.post("/api/bills/add-bills", {
        ...value,
        cartItems,
        subTotal,
        tax,
        totalAmount,
        userId: authData?.user?._id || authData?._id,
        orderSource: "admin",
        paymentBreakdown:
          value.paymentMode === "split"
            ? {
                cash: Number(value.cashAmount || 0),
                upi: Number(value.upiAmount || 0),
              }
            : undefined,
      });

      message.success("Bill Generated");
      dispatch({ type: "CLEAR_CART" });
      navigate("/bills");
    } catch (error) {
      message.error(error?.response?.data?.message || "Something went wrong");
      console.log(error);
    }
  };

  return (
    <DefaultLayout>
      <h1>Cart Page</h1>
      {!cartItems.length && (
        <Card className="admin-empty-card">
          <EmptyState
            icon={<ShoppingCartOutlined />}
            title="Your cart is waiting"
            description="Add a few dishes from the menu and they will appear here for quick billing."
          />
        </Card>
      )}
      {!!cartItems.length && <Table columns={columns} dataSource={cartItems} bordered rowKey="_id" />}
      <div className="d-flex flex-column align-items-end">
        <hr />
        <h3>SUB TOTAL : Rs. <b>{subTotal}</b></h3>
        <Button type="primary" onClick={() => setBillPopup(true)} disabled={!cartItems.length}>
          Create Invoice
        </Button>
      </div>
      <Modal title="Create Invoice" visible={billPopup} onCancel={() => setBillPopup(false)} footer={false}>
        <Form layout="vertical" onFinish={handleSubmit} initialValues={{ paymentMode: "cash", countryCode: "+91" }}>
          <Form.Item name="customerName" label="Customer Name" rules={[{ required: true, message: "Please enter customer name!" }]}> 
            <Input />
          </Form.Item>
          <Form.Item label="Contact Number">
            <Input.Group compact>
              <Form.Item name="countryCode" noStyle>
                <Select style={{ width: 100 }}>
                  <Select.Option value="+91">+91 (India)</Select.Option>
                  <Select.Option value="+1">+1 (USA)</Select.Option>
                  <Select.Option value="+44">+44 (UK)</Select.Option>
                  <Select.Option value="+61">+61 (Australia)</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="customerNumber"
                rules={[
                  { required: true, message: "Please enter customer mobile number!" },
                  { pattern: /^[0-9]{10}$/, message: "Mobile number must be 10 digits!" },
                ]}
                style={{ width: "calc(100% - 100px)" }}
              >
                <Input maxLength={10} placeholder="Enter 10-digit mobile number" />
              </Form.Item>
            </Input.Group>
          </Form.Item>

          <Form.Item name="paymentMode" label="Payment Method" rules={[{ required: true, message: "Please select payment method !" }]}> 
            <Select onChange={(value) => setPaymentMode(value)}>
              <Select.Option value="cash">Cash</Select.Option>
              <Select.Option value="upi">BHIM UPI</Select.Option>
              <Select.Option value="split">Cash + UPI</Select.Option>
            </Select>
          </Form.Item>

          {paymentMode === "split" && (
            <>
              <Form.Item name="cashAmount" label="Cash Amount" rules={[{ required: true, message: "Please enter cash amount" }]}>
                <InputNumber min={0} precision={2} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="upiAmount" label="UPI Amount" rules={[{ required: true, message: "Please enter UPI amount" }]}>
                <InputNumber min={0} precision={2} style={{ width: "100%" }} />
              </Form.Item>
            </>
          )}

          <div className="bill-it">
            <h5>Sub Total : Rs. <b>{subTotal}</b></h5>
            <h4>TAX ({taxRate}%) : Rs. <b>{tax}</b></h4>
            <h3>GRAND TOTAL : Rs. <b>{totalAmount}</b></h3>
          </div>
          <div className="d-flex justify-content-end">
            <Button type="primary" htmlType="submit">
              Generate Bill
            </Button>
          </div>
        </Form>
      </Modal>
    </DefaultLayout>
  );
};

export default CartPage;
