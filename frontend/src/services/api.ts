import axios from 'axios';
import { useAuthStore } from '../stores/authStore';
import { supabase } from './supabase';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(async (config) => {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  const token = data.session?.access_token ?? useAuthStore.getState().token;
  useAuthStore.getState().setToken(token);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      void supabase.auth.signOut().then(({ error: signOutError }) => {
        if (signOutError) console.error('Unable to sign out after an unauthorized API response:', signOutError);
      }).catch((signOutError: unknown) => {
        console.error('Unable to sign out after an unauthorized API response:', signOutError);
      });
      useAuthStore.getState().logout();
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export default api;
