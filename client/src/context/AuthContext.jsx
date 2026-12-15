import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ledTeams, setLedTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const apply = (data) => {
    setUser(data?.user || null);
    setLedTeams(data?.ledTeams || []);
  };

  const refresh = useCallback(async () => {
    try {
      apply(await api.get('/auth/me'));
    } catch {
      apply(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = async () => {
    await api.post('/auth/logout');
    apply(null);
  };

  const isStaff = !!user && ['director', 'admin'].includes(user.role);
  const isEditor = isStaff || ledTeams.length > 0;
  const canManageTeam = (teamId) => isStaff || ledTeams.some((t) => t._id === (teamId?._id || teamId));

  return (
    <AuthContext.Provider value={{ user, ledTeams, loading, apply, refresh, logout, isStaff, isEditor, canManageTeam }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
