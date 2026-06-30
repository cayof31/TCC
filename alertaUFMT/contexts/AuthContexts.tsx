import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

interface User {
  id: number;
  nome: string;
  email: string;
  rga?: string | null;
  tipo: string;
}

interface SignInProps {
  email: string;
  senha: string;
}

interface SignUpProps {
  nome: string;
  email: string;
  senha: string;
  rga?: string;
}

interface AuthContextData {
  signed: boolean;
  user: User | null;
  loading: boolean;
  signIn: (props: SignInProps) => Promise<void>;
  signUp: (props: SignUpProps) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (partial: Partial<User>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStorageData() {
      const storedToken = await AsyncStorage.getItem('@UFMTAuth:token');
      const storedUser = await AsyncStorage.getItem('@UFMTAuth:user');

      if (storedToken && storedUser) {
        api.defaults.headers.Authorization = `Bearer ${storedToken}`;
        setUser(JSON.parse(storedUser));
      }
      setLoading(false);
    }
    loadStorageData();
  }, []);

  async function signIn({ email, senha }: SignInProps) {
    const response = await api.post('/users/login', { email, senha });
    const { token, refreshToken, user } = response.data;

    await AsyncStorage.setItem('@UFMTAuth:token', token);
    await AsyncStorage.setItem('@UFMTAuth:user', JSON.stringify(user));
    if (refreshToken) {
      // RNF10: guarda o refresh token para renovar o acesso automaticamente
      await AsyncStorage.setItem('@UFMTAuth:refreshToken', refreshToken);
    }

    api.defaults.headers.Authorization = `Bearer ${token}`;
    setUser(user);
  }

  async function signUp({ nome, email, senha, rga }: SignUpProps) {
    await api.post('/users', { nome, email, senha, rga });
  }

  async function signOut() {
    // RF12: registra o logout no backend antes de limpar a sessão local
    try {
      await api.post('/users/logout');
    } catch {
      /* logout é client-side; falha de rede não impede sair */
    }
    await AsyncStorage.clear();
    api.defaults.headers.Authorization = '';
    setUser(null);
  }

  // Atualiza os dados do usuário logado em memória e na persistência
  async function updateUser(partial: Partial<User>) {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      AsyncStorage.setItem('@UFMTAuth:user', JSON.stringify(next));
      return next;
    });
  }

  return (
    <AuthContext.Provider
      value={{ signed: !!user, user, signIn, signUp, signOut, updateUser, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
};
