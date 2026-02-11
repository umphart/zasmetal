// src/App.js
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navigation from './components/Navigation';
import DailyRecord from './components/DailyRecord';
import History from './components/History';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';
import ApiService from './services/api';
import authService from './services/auth';
import { normalizeRecord, normalizeRecords } from './utils/dataHelpers';
import './App.css';
import './responsive.css';

// Protected Route component
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
};

// Public Route component (redirect to home if already authenticated)
const PublicRoute = ({ children }) => {
  const { user } = useAuth();
  return !user ? children : <Navigate to="/" />;
};

// src/App.js - Updated AppContent function
function AppContent() {
  const [records, setRecords] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user, loading: authLoading } = useAuth(); // Get auth loading state

  // Load records from backend when user changes
  useEffect(() => {
    if (user) {
      console.log('User authenticated, loading records...');
      loadRecords();
    } else {
      console.log('No user, clearing records...');
      setRecords([]);
      setDataLoading(false);
      setError(null);
    }
  }, [user]);

  const loadRecords = async () => {
    try {
      console.log('Loading records from API...');
      setDataLoading(true);
      setError(null);
      
      const response = await ApiService.getRecords();
      console.log('API response received:', response);
      
      const normalizedRecords = normalizeRecords(response.data);
      console.log('Normalized records:', normalizedRecords);
      
      setRecords(normalizedRecords);
      
      // Also update localStorage as backup
      localStorage.setItem('scrapRecords', JSON.stringify(normalizedRecords));
      
    } catch (err) {
      console.error('Error loading records from API:', err);
      setError('Failed to load records from server. Using local storage data.');
      
      // Fallback to localStorage
      try {
        const savedRecords = localStorage.getItem('scrapRecords');
        if (savedRecords) {
          console.log('Using localStorage fallback...');
          const parsedRecords = JSON.parse(savedRecords);
          const normalizedRecords = normalizeRecords(parsedRecords);
          setRecords(normalizedRecords);
        } else {
          console.log('No localStorage data available');
          setRecords([]);
        }
      } catch (storageError) {
        console.error('Error accessing localStorage:', storageError);
        setRecords([]);
      }
    } finally {
      setDataLoading(false);
    }
  };

  const addRecord = async (newRecord) => {
    try {
      console.log('Adding new record:', newRecord);
      
      // Prepare data for backend
      const recordData = {
        item_name: newRecord.item_name || newRecord.itemName,
        weight: parseFloat(newRecord.weight),
        supplier_name: newRecord.supplier_name || newRecord.supplierName,
        transaction_date: newRecord.transaction_date || newRecord.transactionDate
      };

      // Handle item-specific fields
      if (recordData.item_name === 'Pot') {
        recordData.amount = parseFloat(newRecord.amount) || 0;
        recordData.price_per_kg = 0;
      } else {
        recordData.price_per_kg = parseFloat(newRecord.price_per_kg || newRecord.pricePerKg || 0);
        recordData.amount = 0;
      }

      // Calculate total amount
      if (recordData.item_name === 'Pot') {
        recordData.total_amount = recordData.amount;
      } else {
        recordData.total_amount = recordData.weight * recordData.price_per_kg;
      }

      console.log('Sending to backend:', recordData);

      const response = await ApiService.createRecord(recordData);
      
      // Normalize the response
      const normalizedRecord = normalizeRecord({
        ...response.data,
        transaction_date: recordData.transaction_date
      });
      
      // Update state
      setRecords(prev => [...prev, normalizedRecord]);
      
      // Update localStorage
      const updatedRecords = [...records, normalizedRecord];
      localStorage.setItem('scrapRecords', JSON.stringify(updatedRecords));

      return response.data;
    } catch (err) {
      console.error('Error creating record:', err);
      
      // Fallback: Add to local state and localStorage
      const recordWithId = {
        ...newRecord,
        id: Date.now().toString(),
        timestamp: newRecord.transaction_date || newRecord.transactionDate ? 
          `${(newRecord.transaction_date || newRecord.transactionDate)}T00:00:00.000Z` :
          new Date().toISOString()
      };
      
      const normalizedRecord = normalizeRecord(recordWithId);
      const updatedRecords = [...records, normalizedRecord];
      
      setRecords(updatedRecords);
      localStorage.setItem('scrapRecords', JSON.stringify(updatedRecords));
      
      throw err;
    }
  };

  const deleteRecord = async (id) => {
    try {
      await ApiService.deleteRecord(id);
      
      const updatedRecords = records.filter(record => record.id !== id);
      setRecords(updatedRecords);
      localStorage.setItem('scrapRecords', JSON.stringify(updatedRecords));
      
    } catch (err) {
      console.error('Error deleting record:', err);
      // Fallback to local state update
      const updatedRecords = records.filter(record => record.id !== id);
      setRecords(updatedRecords);
      localStorage.setItem('scrapRecords', JSON.stringify(updatedRecords));
    }
  };

  // Show loading while auth is initializing
  if (authLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Initializing application...</p>
      </div>
    );
  }

  // Show loading while data is loading (only if user exists)
  if (user && dataLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading your records...</p>
      </div>
    );
  }

  // Check for localStorage availability
  const isLocalStorageAvailable = (() => {
    try {
      const test = '__test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      console.error('localStorage is not available:', e);
      return false;
    }
  })();

  return (
    <div className="App">
      <Navigation />
      <div className="container">
        {/* Show localStorage warning if needed */}
        {!isLocalStorageAvailable && (
          <div className="warning-banner">
            <span>⚠️</span>
            Your browser doesn't support local storage. Some features may be limited.
          </div>
        )}
        
        {error && (
          <div className="error-banner">
            <span>⚠️</span>
            {error}
          </div>
        )}
        
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } />
          
          {/* Protected routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <DailyRecord onAddRecord={addRecord} />
            </ProtectedRoute>
          } />
          <Route path="/history" element={
            <ProtectedRoute>
              <History records={records} onDeleteRecord={deleteRecord} />
            </ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard records={records} />
            </ProtectedRoute>
          } />
          
          {/* Redirect to home for unknown routes */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;