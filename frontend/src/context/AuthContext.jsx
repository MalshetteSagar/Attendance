import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_URL = 'http://localhost:8000/api/';

// Create an Axios instance
export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  // Set auth header and save state
  const setSession = (accessToken, refreshToken, userData) => {
    if (accessToken) {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(userData));
      setToken(accessToken);
      setUser(userData);
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    } else {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      delete api.defaults.headers.common['Authorization'];
    }
  };

  useEffect(() => {
    const initialize = async () => {
      const accessToken = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');
      const storedUser = localStorage.getItem('user');

      if (accessToken && storedUser) {
        try {
          // Add auth header
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          setToken(accessToken);
          setUser(JSON.parse(storedUser));
          
          // Optionally verify token with a profile call
          const response = await api.get('profile/');
          setUser(response.data);
          localStorage.setItem('user', JSON.stringify(response.data));
        } catch (error) {
          console.error("Token verification failed, trying refresh...", error);
          if (refreshToken) {
            try {
              const refreshResponse = await axios.post(`${API_URL}token/refresh/`, {
                refresh: refreshToken,
              });
              const newAccessToken = refreshResponse.data.access;
              const userObj = JSON.parse(storedUser);
              setSession(newAccessToken, refreshToken, userObj);
            } catch (refreshErr) {
              console.error("Token refresh failed, logging out...", refreshErr);
              setSession(null);
            }
          } else {
            setSession(null);
          }
        }
      }
      setLoading(false);
    };

    initialize();
  }, []);

  // Axios interceptor to refresh token on 401
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          const refreshToken = localStorage.getItem('refreshToken');
          if (refreshToken) {
            try {
              const refreshResponse = await axios.post(`${API_URL}token/refresh/`, {
                refresh: refreshToken,
              });
              const newAccessToken = refreshResponse.data.access;
              const storedUser = JSON.parse(localStorage.getItem('user'));
              
              setSession(newAccessToken, refreshToken, storedUser);
              originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
              return api(originalRequest);
            } catch (err) {
              setSession(null);
              return Promise.reject(err);
            }
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (username, password) => {
    const response = await api.post('token/', { username, password });
    const { access, refresh, user: userData } = response.data;
    setSession(access, refresh, userData);
    return userData;
  };

  const logout = () => {
    setSession(null);
  };

  const updateProfile = async (formData) => {
    const response = await api.put('profile/', formData);
    setUser(response.data);
    localStorage.setItem('user', JSON.stringify(response.data));
    return response.data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, token, login, logout, updateProfile, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
