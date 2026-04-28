import React, { useEffect, useState } from "react";
import { Button, Card, Form, Input, InputNumber, message } from "antd";
import axios from "axios";
import DefaultLayout from "../components/DefaultLayout";
import { useDispatch } from "react-redux";
import "../styles/AdminPages.css";

const SettingsPage = () => {
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const getSettings = async () => {
    try {
      dispatch({ type: "SHOW_LOADING" });
      const { data } = await axios.get("/api/settings/get-settings");
      form.setFieldsValue(data);
      dispatch({ type: "HIDE_LOADING" });
    } catch (error) {
      dispatch({ type: "HIDE_LOADING" });
      message.error("Unable to load settings");
      console.log(error);
    }
  };

  useEffect(() => {
    getSettings();
    // eslint-disable-next-line
  }, []);

  const handleSubmit = async (values) => {
    try {
      setSaving(true);
      await axios.put("/api/settings/update-settings", values);
      message.success("Settings updated successfully");
      getSettings();
    } catch (error) {
      message.error("Unable to save settings");
      console.log(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DefaultLayout>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <div className="admin-page-kicker">Business Profile</div>
            <h1 className="admin-page-title">Restaurant Settings</h1>
            <p className="admin-page-description">
              Store the details used on invoices and across the POS instead of hardcoding them in components.
            </p>
          </div>
        </div>

        <Card className="admin-form-card">
          <Form form={form} layout="vertical" onFinish={handleSubmit}>
            <Form.Item
              name="restaurantName"
              label="Restaurant Name"
              rules={[{ required: true, message: "Please enter the restaurant name" }]}
            >
              <Input />
            </Form.Item>

            <Form.Item
              name="restaurantPhone"
              label="Phone"
              rules={[{ required: true, message: "Please enter the restaurant phone number" }]}
            >
              <Input />
            </Form.Item>

            <Form.Item
              name="restaurantAddress"
              label="Address"
              rules={[{ required: true, message: "Please enter the restaurant address" }]}
            >
              <Input.TextArea rows={3} />
            </Form.Item>

            <Form.Item
              name="restaurantEmail"
              label="Email"
              rules={[{ required: true, message: "Please enter the restaurant email" }]}
            >
              <Input />
            </Form.Item>

            <Form.Item name="gstNumber" label="GST Number">
              <Input />
            </Form.Item>

            <Form.Item
              name="taxRate"
              label="Tax Rate (%)"
              rules={[{ required: true, message: "Please enter the tax rate" }]}
            >
              <InputNumber min={0} max={100} precision={2} style={{ width: "100%" }} />
            </Form.Item>

            <Form.Item
              name="receiptFooter"
              label="Receipt Footer"
              rules={[{ required: true, message: "Please enter the receipt footer text" }]}
            >
              <Input.TextArea rows={4} />
            </Form.Item>

            <div className="d-flex justify-content-end">
              <Button type="primary" htmlType="submit" loading={saving}>
                Save Settings
              </Button>
            </div>
          </Form>
        </Card>
      </div>
    </DefaultLayout>
  );
};

export default SettingsPage;
