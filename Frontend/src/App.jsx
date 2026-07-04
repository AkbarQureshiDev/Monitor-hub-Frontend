import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import AuthForm from './features/auth/AuthForm';
import AdminDashboard from "./features/dashboard/AdminDashboard";
import EmployeeDashboard from "./features/dashboard/EmployeeDashboard";
import { api, authHeader, setInitialLoadComplete } from './shared/utils/api';
import { socket } from './shared/utils/socket';

// --- Context Setup ---
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// --- Auth Provider Component ---
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const initialToken = localStorage.getItem('token') || sessionStorage.getItem('token');
    const [token, setToken] = useState(initialToken);
    const [isLoading, setIsLoading] = useState(true);

    const verifyToken = async (authToken) => {
        console.log('🔍 Verifying token...', authToken ? 'Token exists' : 'No token');
        
        if (!authToken) {
            console.log('❌ No token found, setting loading to false');
            setUser(null);
            setToken(null);
            setIsLoading(false);
            if (socket.connected) socket.disconnect();
            return;
        }

        try {
            console.log('📡 Calling /api/auth/me...');
            const res = await api.get('/api/auth/me', authHeader(authToken));
            const userData = res.data;
            console.log('✅ Token verified, user:', userData);
            setUser(userData);
            setToken(authToken);
            
            // --- Socket Connection & Authentication ---
            const userId = userData._id || userData.id;
            socket.auth = { userId, role: userData.role, token: authToken };
            if (!socket.connected) {
                socket.connect();
            } else {
                socket.disconnect().connect();
            }

        } catch (error) {
            console.error("❌ Token verification failed:", error);
            
            // Clean up invalid token silently
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
            setUser(null);
            setToken(null);
            if (socket.connected) socket.disconnect();
        } finally {
            console.log('✅ Setting isLoading to false');
            setIsLoading(false);
            // Mark initial load as complete after first token verification attempt
            if (typeof setInitialLoadComplete === 'function') {
                setInitialLoadComplete();
            }
        }
    };

    useEffect(() => {
        verifyToken(token);
    }, []);

    const login = (authToken, role, userData, remember) => {
        const storage = remember ? localStorage : sessionStorage;
        const oppositeStorage = remember ? sessionStorage : localStorage;
        storage.setItem('token', authToken);
        oppositeStorage.removeItem('token');
        verifyToken(authToken);
    };

    const logout = () => {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token'); 
        setToken(null);
        setUser(null);
        if (socket.connected) socket.disconnect();
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

// --- Protected Route Component ---
const ProtectedRoute = ({ children, allowedRoles }) => {
    const authContext = useAuth();
    
    console.log('🛡️ ProtectedRoute - authContext:', authContext);
    
    // Add null check for auth context
    if (!authContext) {
        console.log('⚠️ No auth context');
        return <div className="text-white text-center p-8 bg-gray-900 min-h-screen">Loading...</div>;
    }
    
    const { user, isLoading } = authContext;
    
    console.log('🛡️ ProtectedRoute - isLoading:', isLoading, 'user:', user);

    if (isLoading) {
        console.log('⏳ Still loading...');
        return <div className="text-white text-center p-8 bg-gray-900 min-h-screen">Loading application...</div>;
    }

    if (!user) {
        console.log('❌ No user, redirecting to /auth');
        return <Navigate to="/auth" replace />;
    }
    
    if (allowedRoles && user.role && !allowedRoles.includes(user.role)) {
        console.log('❌ User role not allowed:', user.role, 'allowed:', allowedRoles);
        return <Navigate to={user.role === 'admin' ? '/admin' : '/employee'} replace />;
    }

    console.log('✅ Rendering protected content');
    return children;
};

// --- Home Redirect ---
const HomeRedirect = () => {
    const authContext = useAuth();
    
    // Add null check for auth context
    if (!authContext) {
        return <div className="text-white text-center  bg-gray-900 min-h-screen">Loading...</div>;
    }
    
    const { user, isLoading } = authContext;
    if (isLoading) return <div className="text-white text-center  bg-gray-900 min-h-screen">Loading...</div>;
    if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/employee'} replace />;
    return <Navigate to="/auth" replace />;
};

// --- Not Found Page ---
const NotFound = () => (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-900">
        <h1 className="text-6xl font-bold text-red-500">404</h1>
        <p className="text-xl text-white mt-4">Page Not Found</p>
    </div>
);

// --- Main App Component ---
export default function App() {
    return (
        <MantineProvider>
            <Router>
                <AuthProvider>
                    <div className="min-h-screen w-full bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white m-0 p-0">
                        <Routes>
                            <Route path="/auth" element={<AuthForm />} />
                            
                            <Route 
                                path="/admin/*" 
                                element={
                                    <ProtectedRoute allowedRoles={['admin']}>
                                        <AdminDashboard />
                                    </ProtectedRoute>
                                } 
                            />
                            
                            <Route 
                                path="/employee/*" 
                                element={
                                    <ProtectedRoute allowedRoles={['employee']}>
                                        <EmployeeDashboard />
                                    </ProtectedRoute>
                                } 
                            />
                            
                            <Route path="/" element={<HomeRedirect />} />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </div>
                </AuthProvider>
            </Router>
        </MantineProvider>
    );
}
