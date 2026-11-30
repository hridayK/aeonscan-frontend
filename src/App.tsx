import type { ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { AuthProvider } from "./auth/AuthContext"
import { AppShell } from "./components/AppShell"
import { ProtectedRoute } from "./components/ProtectedRoute"
import { RequireRole } from "./components/RequireRole"
import { DashboardPage } from "./pages/Dashboard"
import { Login } from "./pages/Login"
import { WarehouseMap } from "./pages/Map"
import { UsersPage } from "./pages/Users"
import { ThemeProvider } from "./theme/ThemeContext"

export default function App(): ReactNode {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<WarehouseMap />} />
              <Route
                path="/dashboard"
                element={
                  <RequireRole roles={["ADMIN", "AUDITOR"]}>
                    <DashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="/users"
                element={
                  <RequireRole roles={["ADMIN"]}>
                    <UsersPage />
                  </RequireRole>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
