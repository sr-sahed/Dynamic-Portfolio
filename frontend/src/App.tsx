import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { PublicPortfolioPage } from "./pages/public/PublicPortfolioPage";
import { PreviewPage } from "./pages/preview/PreviewPage";
import { LoginPage } from "./pages/admin/LoginPage";
import { DashboardPage } from "./pages/admin/DashboardPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Live Portfolio Delivery */}
          <Route path="/" element={<PublicPortfolioPage />} />
          <Route path="/p/:slug" element={<PublicPortfolioPage />} />

          {/* Admin Owner Sign In */}
          <Route path="/admin/login" element={<LoginPage />} />

          {/* Protected Live Draft Preview */}
          <Route
            path="/preview"
            element={
              <ProtectedRoute>
                <PreviewPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Admin Studio Dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
