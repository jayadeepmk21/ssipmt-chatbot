
import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem('adminToken');

    if (!token) {
        // Redirect to login if no token found
        return <Navigate to="/login" replace />;
    }

    // Optional: Add simple expiry check here (decode jwt) 
    // but for now, simple existence check allows the request to fire.
    // The backend 401 will catch invalid tokens.

    return children;
};

export default ProtectedRoute;
