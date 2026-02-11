import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

// Updated ProtectedRoute component
const ProtectedRoute = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  
  if (authLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }
  
  if (!user) {
    // Store the attempted URL for redirect after login
    const currentPath = window.location.pathname + window.location.search;
    if (currentPath !== '/login') {
      sessionStorage.setItem('redirectAfterLogin', currentPath);
    }
    return <Navigate to="/login" />;
  }
  
  return children;
};

// Updated PublicRoute component
const PublicRoute = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  
  if (authLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    );
  }
  
  if (user) {
    // Redirect to the stored URL or home
    const redirectPath = sessionStorage.getItem('redirectAfterLogin') || '/';
    sessionStorage.removeItem('redirectAfterLogin');
    return <Navigate to={redirectPath} />;
  }
  
  return children;
};

export default ProtectedRoute;