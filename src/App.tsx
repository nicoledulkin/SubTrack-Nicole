import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { BarChart3, LayoutDashboard, LogIn, LogOut } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './contexts/AuthContext'

function App() {
  const { session, signOut } = useAuth()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-gray-900 text-white'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <nav className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <span className="text-lg font-bold">SubTrack</span>
            <div className="flex items-center gap-2">
              {session ? (
                <>
                  <NavLink to="/" end className={linkClass}>
                    <LayoutDashboard size={16} />
                    Dashboard
                  </NavLink>
                  <NavLink to="/analytics" className={linkClass}>
                    <BarChart3 size={16} />
                    Analytics
                  </NavLink>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
                  >
                    <LogOut size={16} />
                    Sign out
                  </button>
                </>
              ) : (
                <NavLink to="/login" className={linkClass}>
                  <LogIn size={16} />
                  Login
                </NavLink>
              )}
            </div>
          </div>
        </nav>

        <main className="mx-auto max-w-5xl px-4 py-8">
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/analytics" element={<Analytics />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
