import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const savedToken = localStorage.getItem('medislot_token');
    const savedUser = localStorage.getItem('medislot_user');
    const parsedUser = savedUser ? JSON.parse(savedUser) : null;
    return {
      user: parsedUser,
      token: savedToken || null,
      role: parsedUser?.role || null
    };
  });

  const login = (userData, jwtToken) => {
    localStorage.setItem('medislot_token', jwtToken);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setAuth({
      user: userData,
      token: jwtToken,
      role: userData.role
    });
  };

  const logout = () => {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setAuth({ user: null, token: null, role: null });
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);