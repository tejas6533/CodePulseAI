
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Home from "./pages/Home";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Repositories from "./pages/Repositories";
import ProjectAnalysis from "./pages/ProjectAnalysis";
import AIChat from "./pages/AIChat";
import CodeQuality from "./pages/CodeQuality";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/repositories" element={<Repositories />} />

          <Route
            path="/repositories/:id/analysis"
            element={<ProjectAnalysis />}
          />

          {/* AI Chat */}
          <Route
            path="/chat/:id"
            element={<AIChat />}
          />

          {/* Code Quality */}
          <Route
            path="/code-quality"
            element={<CodeQuality />}
          />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
