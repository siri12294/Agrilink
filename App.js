import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import FarmerProducts from './pages/farmer/FarmerProducts';
import FarmerOrders from './pages/farmer/FarmerOrders';
import FarmerPreOrders from './pages/farmer/FarmerPreOrders';
import CustomerHome from './pages/customer/CustomerHome';
import ProductDetail from './pages/customer/ProductDetail';
import Cart from './pages/customer/Cart';
import CustomerOrders from './pages/customer/CustomerOrders';
import Checkout from './pages/customer/Checkout';
import TransporterDashboard from './pages/transporter/TransporterDashboard';
import CustomerPreOrders from './pages/customer/CustomerPreOrders';
import PreOrderShop from './pages/customer/PreOrderShop';
import Navbar from './components/Navbar';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/dashboard" />;
  return children;
};

function AppRoutes() {
  const { user } = useAuth();
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />

        {/* Role-specific login pages */}
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/login/farmer" element={user ? <Navigate to="/dashboard" /> : <Login role="FARMER" />} />
        <Route path="/login/customer" element={user ? <Navigate to="/dashboard" /> : <Login role="CUSTOMER" />} />
        <Route path="/login/transporter" element={user ? <Navigate to="/dashboard" /> : <Login role="TRANSPORTER" />} />

        {/* Role-specific register pages */}
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        <Route path="/register/farmer" element={user ? <Navigate to="/dashboard" /> : <Register role="FARMER" />} />
        <Route path="/register/customer" element={user ? <Navigate to="/dashboard" /> : <Register role="CUSTOMER" />} />
        <Route path="/register/transporter" element={user ? <Navigate to="/dashboard" /> : <Register role="TRANSPORTER" />} />

        <Route path="/dashboard" element={
          user ? (
            user.role === 'FARMER' ? <Navigate to="/farmer/dashboard" /> :
            user.role === 'TRANSPORTER' ? <Navigate to="/transporter/dashboard" /> :
            <Navigate to="/shop" />
          ) : <Navigate to="/login" />
        } />

        <Route path="/farmer/dashboard" element={<ProtectedRoute role="FARMER"><FarmerDashboard /></ProtectedRoute>} />
        <Route path="/farmer/products" element={<ProtectedRoute role="FARMER"><FarmerProducts /></ProtectedRoute>} />
        <Route path="/farmer/orders" element={<ProtectedRoute role="FARMER"><FarmerOrders /></ProtectedRoute>} />
        <Route path="/farmer/preorders" element={<ProtectedRoute role="FARMER"><FarmerPreOrders /></ProtectedRoute>} />
        <Route path="/shop" element={<CustomerHome />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<ProtectedRoute role="CUSTOMER"><Cart /></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute role="CUSTOMER"><Checkout /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute role="CUSTOMER"><CustomerOrders /></ProtectedRoute>} />
        <Route path="/preorders" element={<PreOrderShop />} />
        <Route path="/my-preorders" element={<ProtectedRoute role="CUSTOMER"><CustomerPreOrders /></ProtectedRoute>} />
        <Route path="/transporter/dashboard" element={<ProtectedRoute role="TRANSPORTER"><TransporterDashboard /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1b4332',
              color: 'white',
              borderRadius: '12px',
              padding: '14px 20px',
              fontSize: '14px',
              fontWeight: '500',
              boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
              maxWidth: '420px',
            },
            success: {
              style: { background: '#065f46' },
              iconTheme: { primary: '#6ee7b7', secondary: '#065f46' },
            },
            error: {
              style: { background: '#7f1d1d', color: 'white' },
              iconTheme: { primary: '#fca5a5', secondary: '#7f1d1d' },
            },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
