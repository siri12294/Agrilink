import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      authAPI.me()
        .then(r => {
          const u = r.data.data;
          // Normalize: /me returns {id, name, email, role, ...}
          setUser({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            phone: u.phone,
            address: u.address,
            farmName: u.farmName,
            farmLocation: u.farmLocation,
            farmDescription: u.farmDescription,
            vehicleType: u.vehicleType,
            vehicleNumber: u.vehicleNumber,
            serviceArea: u.serviceArea,
          });
        })
        .catch(() => { localStorage.clear(); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (data, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', data.role);
    setUser({
      id: data.userId,
      name: data.name,
      email: data.email,
      role: data.role,
      phone: data.phone,
      address: data.address,
      farmName: data.farmName,
      farmLocation: data.farmLocation,
      vehicleType: data.vehicleType,
      vehicleNumber: data.vehicleNumber,
      serviceArea: data.serviceArea,
    });
  };

  const logout = () => { localStorage.clear(); setUser(null); };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
