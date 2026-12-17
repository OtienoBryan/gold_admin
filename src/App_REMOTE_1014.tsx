import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Chat from './pages/Chat'
import Notices from './pages/Notices'
import MasterSales from './pages/MasterSales'
import SalesSummary from './pages/SalesSummary'
import ProductPerformance from './pages/ProductPerformance'
import SalesReps from './pages/SalesReps'
import StaffPage from './pages/Staff'
import ReceivableAging from './pages/ReceivableAging'
import Invoices from './pages/Invoices'
import CustomerOrder from './pages/CustomerOrder'
import Layout from './components/Layout'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <Routes>
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} 
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/notices" element={<Notices />} />
                <Route path="/sales" element={<MasterSales />} />
                <Route path="/sales-summary" element={<SalesSummary />} />
                <Route path="/product-performance" element={<ProductPerformance />} />
                <Route path="/sales-reps" element={<SalesReps />} />
                <Route path="/staff" element={<StaffPage />} />
                <Route path="/receivable-aging" element={<ReceivableAging />} />
                <Route path="/invoices" element={<Invoices />} />
                <Route path="/customer-orders" element={<CustomerOrder />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App
