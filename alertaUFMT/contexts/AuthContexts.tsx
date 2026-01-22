import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

interface SignInProps {
  email: string;
  senha: string;
}

interface SignUpProps{
    nome: string;
    email: string;
    senha: string;
}

export const AuthContext = createContext({} as any);

export const AuthProvider = ({ children }: any) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStorageData() {
      // Verifica se já tem token salvo no celular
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

  async function signIn({email, senha} : SignInProps) {
    const response = await api.post('/users/login', { email, senha });
    const { token, user } = response.data;

    // Salva no celular para não precisar logar toda vez
    await AsyncStorage.setItem('@UFMTAuth:token', token);
    await AsyncStorage.setItem('@UFMTAuth:user', JSON.stringify(user));

    api.defaults.headers.Authorization = `Bearer ${token}`;
    setUser(user);
  }

  async function signUp({nome, email, senha} : SignUpProps) {
    // Apenas registra e não loga automaticamente (opcional)
    await api.post('/users', {nome, email, senha });
  }

  async function signOut() {
    await AsyncStorage.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ signed: !!user, user, signIn, signUp, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};