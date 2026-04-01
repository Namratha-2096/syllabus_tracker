import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateSubject from './pages/CreateSubject';
import SubjectTracker from './pages/SubjectTracker';
import Profile from './pages/Profile';
import { useContext } from 'react';

// Redirect to dashboard if logged in
const PublicRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" />;
  
  return children;
};

// Main App component
function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route 
            path="/" 
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/create-subject" 
            element={
              <ProtectedRoute>
                <CreateSubject />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/subject/:id" 
            element={
              <ProtectedRoute>
                <SubjectTracker />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
