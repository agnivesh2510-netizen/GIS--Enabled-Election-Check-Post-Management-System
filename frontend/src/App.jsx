import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Overview from './pages/Overview'
import GisMap from './pages/GisMap'
import CheckPosts from './pages/CheckPosts'
import Inspections from './pages/Inspections'
import InspectionNew from './pages/InspectionNew'
import InspectionDetail from './pages/InspectionDetail'
import Drivers from './pages/Drivers'
import Documents from './pages/Documents'
import CashGoods from './pages/CashGoods'
import Violations from './pages/Violations'
import Incidents from './pages/Incidents'
import Evidence from './pages/Evidence'
import LiveMonitoring from './pages/LiveMonitoring'
import Analytics from './pages/Analytics'
import Administration from './pages/Administration'

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner label="Restoring your session" />
      </div>
    )
  }
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return children
}

function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Overview />} />
        <Route path="map" element={<GisMap />} />
        <Route path="check-posts" element={<CheckPosts />} />
        <Route path="inspections" element={<Inspections />} />
        <Route path="inspections/new" element={<InspectionNew />} />
        <Route path="inspections/:id" element={<InspectionDetail />} />
        <Route path="drivers" element={<Drivers />} />
        <Route path="documents" element={<Documents />} />
        <Route path="cash-goods" element={<CashGoods />} />
        <Route path="violations" element={<Violations />} />
        <Route path="incidents" element={<Incidents />} />
        <Route path="evidence" element={<Evidence />} />
        <Route path="live" element={<LiveMonitoring />} />
        <Route path="analytics" element={<Analytics />} />
        <Route
          path="admin"
          element={
            <RequireAdmin>
              <Administration />
            </RequireAdmin>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
