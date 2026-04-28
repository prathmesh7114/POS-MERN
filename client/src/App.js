import "antd/dist/antd.min.css";
import { BrowserRouter, Routes, Route, Navigate, } from "react-router-dom";
import CartPage from "./pages/CartPage";
import Homepage from "./pages/Homepage";
import ItemPage from "./pages/ItemPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BillsPage from "./pages/BillsPage";
import CustomerPage from "./pages/CustomerPage";
import TableOrderPage from "./pages/TableOrderPage";
import TablesPage from "./pages/TablesPage";
import LiveOrdersPage from "./pages/LiveOrdersPage";
import SettingsPage from "./pages/SettingsPage";




function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={
            <ProtectedRoute>
              <Homepage />
            </ProtectedRoute>
            } />
          <Route path="/items" element={
            <ProtectedRoute>
              <ItemPage />
            </ProtectedRoute>
            } />
          <Route path="/cart" element={
            <ProtectedRoute>
              <CartPage />
            </ProtectedRoute>
            } />
          <Route path="/bills" element={
            <ProtectedRoute>
              <BillsPage />
            </ProtectedRoute>
            } />
          <Route path="/customers" element={
            <ProtectedRoute>
              <CustomerPage />
            </ProtectedRoute>
            } />
          <Route path="/live-orders" element={
            <ProtectedRoute>
              <LiveOrdersPage />
            </ProtectedRoute>
            } />
          <Route path="/tables" element={
            <ProtectedRoute>
              <TablesPage />
            </ProtectedRoute>
            } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
            } />
          <Route path="/table/:tableId" element={<TableOrderPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;

export function ProtectedRoute({children}){
  const auth = JSON.parse(localStorage.getItem("auth") || "null");

  if (auth?.token) {
    return children;
  }
  else{
    return <Navigate to="/login" />;
  }
}
