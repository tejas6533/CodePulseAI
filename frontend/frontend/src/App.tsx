
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// Public Pages
import Home from "./pages/Home";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Components
import ProtectedRoute from "./components/ProtectedRoute";

// Protected Pages
import Dashboard from "./pages/Dashboard";
import Repositories from "./pages/Repositories";
import ProjectAnalysis from "./pages/ProjectAnalysis";
import ArchitectureVisualizer from "./pages/ArchitectureVisualizer";
import AIChat from "./pages/AIChat";
import CodeQuality from "./pages/CodeQuality";
import AICodeReview from "./pages/AICodeReview";
import AICodeReviewHistory from "./pages/AICodeReviewHistory";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ================================================== */}
        {/* PUBLIC ROUTES */}
        {/* ================================================== */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Navigate to="/" replace />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Forgot Password */}
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        {/* Reset Password */}
        <Route
          path="/reset-password/:uid/:token"
          element={<ResetPassword />}
        />


        {/* ================================================== */}
        {/* PROTECTED ROUTES */}
        {/* ================================================== */}

        <Route element={<ProtectedRoute />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/repositories"
            element={<Repositories />}
          />

          <Route
            path="/repositories/:id/analysis"
            element={<ProjectAnalysis />}
          />

          <Route
            path="/repositories/:id/architecture"
            element={<ArchitectureVisualizer />}
          />

          {/* AI Chat - Direct Access */}
          <Route
            path="/ai-chat"
            element={<AIChat />}
          />

          {/* Existing Conversation Route */}
          <Route
            path="/chat/:id"
            element={<AIChat />}
          />

          <Route
            path="/code-quality"
            element={<CodeQuality />}
          />

          <Route
            path="/ai-code-review"
            element={<AICodeReview />}
          />

          <Route
            path="/ai-code-review/history"
            element={<AICodeReviewHistory />}
          />

        </Route>


        {/* ================================================== */}
        {/* FALLBACK ROUTE */}
        {/* ================================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
