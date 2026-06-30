import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const baseURL = process.env.EXPO_PUBLIC_API_URL;

const api = axios.create({
  baseURL,
  timeout: 10000,
});

// RNF10: ao receber 401, tenta renovar o token de acesso uma vez e refaz a requisição
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const url: string = original?.url ?? '';

    const isAuthRoute =
      url.includes('/users/login') ||
      url.includes('/users/refresh') ||
      url.includes('/users/logout');

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        const refreshToken = await AsyncStorage.getItem('@UFMTAuth:refreshToken');
        if (!refreshToken) throw new Error('sem refresh token');

        const { data } = await axios.post(`${baseURL}/users/refresh`, {
          refreshToken,
        });

        await AsyncStorage.setItem('@UFMTAuth:token', data.token);
        api.defaults.headers.Authorization = `Bearer ${data.token}`;
        original.headers = {
          ...original.headers,
          Authorization: `Bearer ${data.token}`,
        };
        return api(original);
      } catch {
        // Refresh falhou: limpa a sessão local
        await AsyncStorage.multiRemove([
          '@UFMTAuth:token',
          '@UFMTAuth:user',
          '@UFMTAuth:refreshToken',
        ]);
        api.defaults.headers.Authorization = '';
      }
    }

    return Promise.reject(error);
  },
);

export default api;
