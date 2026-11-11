import axios from 'axios';

const getBaseUrl = (): string => {
  let url = (import.meta.env.VITE_API_URL || '').trim();
  if (url.endsWith('/')) {
    url = url.slice(0, -1);
  }
  if (url.endsWith('/api')) {
    url = url.slice(0, -4);
  }
  return url;
};

export const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bv_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle session expirations
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('bv_token');
      localStorage.removeItem('bv_user');
      window.location.href = '/login?expired=true';
    }
    return Promise.reject(error);
  }
);

export const formatCurrency = (cents: string | number | bigint): string => {
  const num = typeof cents === 'string' ? parseInt(cents, 10) : Number(cents);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num / 100);
};

export const truncateHash = (hash: string, lead = 8, trail = 8): string => {
  if (!hash || hash.length <= lead + trail) return hash;
  return `${hash.slice(0, lead)}...${hash.slice(-trail)}`;
};

