import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Register from "./components/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./components/Dashboard";
import StoreConfiguration from "./components/StoreConfiguration";

// NEW PAGES
import StoreTransactions from "./components/StoreTransactions";
import Planning from "./components/Planning";
import MIS from "./components/MIS";

function AppContent() {
  const location = useLocation();

  // Pages where Navbar should be visible
  const protectedPages = [
    "/dashboard",
    "/store-configuration",
    "/store-transactions",
    "/planning",
    "/mis",
  ];

  const showNavbar = protectedPages.includes(location.pathname);

  return (
    <div className="min-h-screen bg-gray-50">
      {showNavbar && <Navbar />}

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin */}
        <Route
          path="/store-configuration"
          element={
            <ProtectedRoute>
              <StoreConfiguration />
            </ProtectedRoute>
          }
        />

        {/* Store Transactions */}
        <Route
          path="/store-transactions"
          element={
            <ProtectedRoute>
              <StoreTransactions />
            </ProtectedRoute>
          }
        />

        {/* Planning */}
        <Route
          path="/planning"
          element={
            <ProtectedRoute>
              <Planning />
            </ProtectedRoute>
          }
        />

        {/* MIS */}
        <Route
          path="/mis"
          element={
            <ProtectedRoute>
              <MIS />
            </ProtectedRoute>
          }
        />

        {/* Default Route */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Catch All */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;