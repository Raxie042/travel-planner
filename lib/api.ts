import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRateLimiter } from './rateLimiter';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.example.com';
const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user_data';

interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

interface ApiResponse<T = any> {
  data: T;
  error?: ApiErrorResponse | null;
}

class ApiClient {
  private instance: AxiosInstance;
  private isRefreshing = false;
  private refreshSubscribers: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];
  public onSessionExpired: (() => void) | null = null;

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.instance.interceptors.request.use(
      async (config) => {
        // ── Client-side rate limiting ──────────────────────────────────────────
        // Throttle if the app is firing too many requests (e.g. rapid navigation).
        await apiRateLimiter.throttle();

        try {
          const token = await AsyncStorage.getItem(TOKEN_KEY);
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error('Error retrieving token:', error);
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.instance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError<ApiErrorResponse>) => {
        const originalRequest = error.config as any;

        // Handle 401 Unauthorized - token expired
        if (error.response?.status === 401 && !originalRequest._retry) {
          if (!this.isRefreshing) {
            this.isRefreshing = true;
            originalRequest._retry = true;

            try {
              const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
              if (!refreshToken) {
                throw new Error('No refresh token available');
              }

              const response = await this.instance.post('/api/auth/refresh', {
                refresh_token: refreshToken,
              });

              // Backend wraps all responses as { success, data: { token, refresh_token, user } }
              const payload = response.data?.data ?? response.data;
              const newToken = payload?.token;
              const newRefreshToken = payload?.refresh_token;

              if (!newToken) throw new Error('No token in refresh response');

              await AsyncStorage.setItem(TOKEN_KEY, newToken);
              if (newRefreshToken) {
                await AsyncStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
              }
              if (payload?.user) {
                await AsyncStorage.setItem(USER_KEY, JSON.stringify(payload.user));
              }

              this.isRefreshing = false;
              this.onRefreshed(newToken);

              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return this.instance(originalRequest);
            } catch (refreshError) {
              this.isRefreshing = false;
              await this.clearAuthData();
              this.onRefreshFailed(refreshError);
              this.onSessionExpired?.();
              return Promise.reject(refreshError);
            }
          } else {
            return new Promise((resolve, reject) => {
              this.addRefreshSubscriber(
                (token: string) => {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                  resolve(this.instance(originalRequest));
                },
                (err: any) => reject(err)
              );
            });
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private onRefreshed(token: string) {
    this.refreshSubscribers.forEach(({ resolve }) => resolve(token));
    this.refreshSubscribers = [];
  }

  private onRefreshFailed(error: any) {
    this.refreshSubscribers.forEach(({ reject }) => reject(error));
    this.refreshSubscribers = [];
  }

  private addRefreshSubscriber(resolve: (token: string) => void, reject: (err: any) => void) {
    this.refreshSubscribers.push({ resolve, reject });
  }

  async get<T = any>(url: string, config?: any): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.get<T>(url, config);
      return { data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async post<T = any>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.post<T>(url, data, config);
      return { data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async put<T = any>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.put<T>(url, data, config);
      return { data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async patch<T = any>(url: string, data?: any, config?: any): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.patch<T>(url, data, config);
      return { data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async delete<T = any>(url: string, config?: any): Promise<ApiResponse<T>> {
    try {
      const response = await this.instance.delete<T>(url, config);
      return { data: response.data };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: any): ApiResponse {
    const apiError: ApiErrorResponse = {
      message: 'An error occurred',
    };

    if (error.response?.data?.message) {
      apiError.message = error.response.data.message;
      apiError.statusCode = error.response.status;
    } else if (error.message) {
      apiError.message = error.message;
    }

    console.error('API Error:', apiError);
    return { data: null, error: apiError };
  }

  async clearAuthData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY]);
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  }

  async getStoredToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
  }

  async getStoredRefreshToken(): Promise<string | null> {
    return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  }

  async setAuthTokens(token: string, refreshToken: string): Promise<void> {
    try {
      await AsyncStorage.multiSet([
        [TOKEN_KEY, token],
        [REFRESH_TOKEN_KEY, refreshToken],
      ]);
    } catch (error) {
      console.error('Error setting auth tokens:', error);
    }
  }

  async getStoredUser(): Promise<any> {
    try {
      const userData = await AsyncStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error retrieving user data:', error);
      return null;
    }
  }

  async setStoredUser(user: any): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Error storing user data:', error);
    }
  }
}

export const api = new ApiClient();
export type { ApiResponse };
