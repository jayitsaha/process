import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser as loginApi, getMe } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('claimflow_token');
    const savedUser = localStorage.getItem('claimflow_user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      getMe()
        .then(res => {
          setUser(res.data);
          localStorage.setItem('claimflow_user', JSON.stringify(res.data));
        })
        .catch(() => {
          localStorage.removeItem('claimflow_token');
          localStorage.removeItem('claimflow_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await loginApi(email, password);
    localStorage.setItem('claimflow_token', res.data.token);
    localStorage.setItem('claimflow_user', JSON.stringify(res.data.user));
    setUser(res.data.user);

    const roleRoutes = {
      insurer_admin: '/insurer',
      tpa_intake: '/intake',
      tpa_processor: '/processor',
      tpa_manager: '/manager',
    };
    navigate(roleRoutes[res.data.user.role] || '/');
    return res;
  };

  const logout = () => {
    localStorage.removeItem('claimflow_token');
    localStorage.removeItem('claimflow_user');
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
