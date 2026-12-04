
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// Shared layout
import Layout from "./components/layout/Layout";

// Authentication
import ProtectedRoute from "./components/auth/shared/ProtectedRoute";
import PublicRoute from "./components/auth/shared/PublicRoute";

// Pages
import HomePage from "./pages/HomePage/HomePage";
import InventoryPage from "./pages/InventoryPage/InventoryPage";
import RegisterPage from "./pages/RegisterPage/RegisterPage";
import LoginPage from "./pages/LoginPage/LoginPage";
import VerifyEmailPage from "./pages/VerifyEmailPage/VerifyEmailPage";
import PendingVerificationPage from "./pages/VerifyEmailPage/PendingVerificationPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage/ResetPasswordPage";

/**
 * Defines Walo's public and protected routes.
 *
 * Guests can register and log in.
 * Dashboard and inventory require a verified account.
 */
export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* PUBLIC ACCOUNT RECOVERY */}

      <Route
        path="/verify-email"
        element={<VerifyEmailPage />}
      />

      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage />}
      />

      <Route
        path="/reset-password"
        element={<ResetPasswordPage />}
      />

      {/* GUEST ROUTES */}

      <Route element={<PublicRoute />}>
        <Route
          path="/register"
          element={<RegisterPage />}
        />
        <Route
          path="/login"
          element={<LoginPage />}
        />
      </Route>

      {/* AUTHENTICATED ROUTES */}

      <Route element={<ProtectedRoute />}>
        <Route
          path="/verify-email/pending"
          element={<PendingVerificationPage />}
        />

        <Route
          element={<ProtectedRoute requireVerifiedEmail />}
        >
          <Route element={<Layout />}>
            <Route
              path="/dashboard"
              element={<HomePage />}
            />

            <Route
              path="/inventory"
              element={<InventoryPage />}
            />
          </Route>
        </Route>
      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
