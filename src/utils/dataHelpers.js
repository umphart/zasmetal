// src/utils/dataHelpers.js
export const normalizeRecord = (record) => {
  // First, validate input
  if (!record || typeof record !== 'object') {
    console.warn('normalizeRecord: Invalid record input:', record);
    return createDefaultRecord();
  }

  // Handle both camelCase and snake_case input
  const itemName = record.item_name || record.itemName;
  const supplierName = record.supplier_name || record.supplierName;
  const transactionDate = record.transaction_date || record.transactionDate;
  const pricePerKg = record.price_per_kg || record.pricePerKg;
  const amount = record.amount;
  
  // Generate a safe transaction date
  const getSafeTransactionDate = () => {
    if (transactionDate) {
      return transactionDate;
    }
    
    try {
      const now = new Date();
      if (isNaN(now.getTime())) {
        return '1970-01-01'; // Fallback date
      }
      const isoString = now.toISOString();
      if (isoString && typeof isoString === 'string') {
        return isoString.split('T')[0];
      }
    } catch (error) {
      console.warn('Error generating transaction date:', error);
    }
    
    return '1970-01-01'; // Ultimate fallback
  };

  return {
    id: record.id || record._id || Date.now().toString(),
    itemName: itemName || '',
    weight: parseFloat(record.weight) || 0,
    pricePerKg: parseFloat(pricePerKg) || 0,
    amount: parseFloat(amount) || 0,
    supplierName: supplierName || '',
    transactionDate: getSafeTransactionDate(),
    totalAmount: parseFloat(record.total_amount || record.totalAmount) || 0,
    // Add timestamp for sorting
    timestamp: record.timestamp || record.created_at || new Date().toISOString(),
    // For backward compatibility
    displayDate: getSafeTransactionDate(),
    // Preserve the original record for debugging
    _raw: record
  };
};

export const normalizeRecords = (records) => {
  if (!records) {
    console.warn('normalizeRecords: No records provided');
    return [];
  }
  
  if (!Array.isArray(records)) {
    console.warn('normalizeRecords: Expected array, got:', typeof records, records);
    return [];
  }
  
  const normalized = records.map(record => {
    try {
      return normalizeRecord(record);
    } catch (error) {
      console.error('Error normalizing record:', error, 'Record:', record);
      return createDefaultRecord();
    }
  }).filter(record => record !== null && record !== undefined);
  
  return normalized;
};

// Create a default record for error cases
const createDefaultRecord = () => {
  const fallbackDate = () => {
    try {
      const date = new Date();
      if (isNaN(date.getTime())) {
        return '1970-01-01';
      }
      return date.toISOString().split('T')[0];
    } catch {
      return '1970-01-01';
    }
  };
  
  return {
    id: Date.now().toString(),
    itemName: '',
    weight: 0,
    pricePerKg: 0,
    amount: 0,
    supplierName: '',
    transactionDate: fallbackDate(),
    totalAmount: 0,
    timestamp: new Date().toISOString(),
    displayDate: fallbackDate(),
    _raw: {}
  };
};

// Safe number formatting
export const formatNumber = (num) => {
  if (num === null || num === undefined || num === '') return '0.00';
  const number = typeof num === 'number' ? num : parseFloat(num);
  return isNaN(number) ? '0.00' : number.toFixed(2);
};

// Safe currency formatting
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '₦0.00';
  const number = typeof amount === 'number' ? amount : parseFloat(amount);
  return isNaN(number) ? '₦0.00' : `₦${number.toFixed(2)}`;
};

// SAFE date formatting - handle all edge cases
export const formatDisplayDate = (record) => {
  if (!record || typeof record !== 'object') {
    return 'No date';
  }
  
  let dateString = record.displayDate || record.transactionDate || 
                  record.timestamp || record.created_at || record.transaction_date;
  
  if (!dateString) {
    return 'No date';
  }
  
  try {
    // If it's already a date string like "2024-01-01"
    if (typeof dateString === 'string' && dateString.includes('T')) {
      dateString = dateString.split('T')[0];
    }
    
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    
    return date.toLocaleDateString();
  } catch (error) {
    console.warn('Error formatting display date:', error, 'Record:', record);
    return 'Date error';
  }
};

// SAFE date-time formatting
export const formatDateTime = (record) => {
  if (!record || typeof record !== 'object') {
    return 'No date';
  }
  
  let dateString = record.timestamp || record.created_at || 
                  record.transactionDate || record.transaction_date;
  
  if (!dateString) {
    return 'No date';
  }
  
  try {
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    
    // If it's just a date without time (like from transactionDate)
    if (dateString.length === 10 && dateString.includes('-')) {
      return date.toLocaleDateString();
    }
    
    return date.toLocaleString();
  } catch (error) {
    console.warn('Error formatting date-time:', error, 'Record:', record);
    return 'Date error';
  }
};

// Helper function to safely split date strings
export const safeSplitDate = (dateString, delimiter = 'T') => {
  if (!dateString || typeof dateString !== 'string') {
    console.warn('safeSplitDate: Invalid input:', dateString);
    return ['', ''];
  }
  
  try {
    const parts = dateString.split(delimiter);
    return parts;
  } catch (error) {
    console.warn('Error splitting date string:', error, 'String:', dateString);
    return ['', ''];
  }
};