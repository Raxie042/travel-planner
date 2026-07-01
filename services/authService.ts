import { api } from '../lib/api';

interface User {
  id: string;
  email: string;
  name?: string;
  [key: string]: any;
}

interface SignUpData {
  email: string;
  password: string;
  name?: string;
}

interface SignInData {
  email: string;
  password: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

class AuthenticationService {
  private listeners: ((state: AuthState) => void)[] = [];

  constructor() {
    api.onSessionExpired = () => {
      this.notifyListeners({ user: null, isAuthenticated: false, isLoading: false });
    };
    this.initializeFromStorage();
  }

  private async initializeFromStorage() {
    try {
      const user = await api.getStoredUser();
      this.notifyListeners({
        user,
        isAuthenticated: !!user,
        isLoading: false,
      });
    } catch {
      this.notifyListeners({ user: null, isAuthenticated: false, isLoading: false });
    }
  }

  async signUp(data: SignUpData): Promise<{ user: User | null; error: any }> {
    try {
      const response = await api.post('/api/auth/signup', {
        email: data.email,
        password: data.password,
        name: data.name,
      });

      if (response.error) {
        return { user: null, error: { message: response.error.message } };
      }

      const { token, refresh_token, user } = response.data.data;
      await api.setAuthTokens(token, refresh_token);
      await api.setStoredUser(user);

      this.notifyListeners({ user, isAuthenticated: true, isLoading: false });
      return { user, error: null };
    } catch (err: any) {
      return { user: null, error: { message: err.message || 'Sign up failed' } };
    }
  }

  async signIn(data: SignInData): Promise<{ user: User | null; error: any }> {
    try {
      const response = await api.post('/api/auth/signin', {
        email: data.email,
        password: data.password,
      });

      if (response.error) {
        return { user: null, error: { message: response.error.message } };
      }

      const { token, refresh_token, user } = response.data.data;
      await api.setAuthTokens(token, refresh_token);
      await api.setStoredUser(user);

      this.notifyListeners({ user, isAuthenticated: true, isLoading: false });
      return { user, error: null };
    } catch (err: any) {
      return { user: null, error: { message: err.message || 'Sign in failed' } };
    }
  }

  async signOut(): Promise<{ error: any }> {
    try {
      await api.post('/api/auth/signout');
    } catch {
      // best-effort
    } finally {
      await api.clearAuthData();
      this.notifyListeners({ user: null, isAuthenticated: false, isLoading: false });
    }
    return { error: null };
  }

  async getUser(): Promise<User | null> {
    // Return cached user immediately so screens don't block on a network call.
    // Refresh silently in the background.
    const stored = await api.getStoredUser();
    if (stored) {
      api.get('/api/auth/profile').then(async (response) => {
        if (!response.error && response.data?.data?.user) {
          await api.setStoredUser(response.data.data.user);
          this.notifyListeners({ user: response.data.data.user, isAuthenticated: true, isLoading: false });
        }
      }).catch(() => {});
      return stored;
    }
    // No cached user — hit the network once
    try {
      const response = await api.get('/api/auth/profile');
      if (response.error || !response.data?.data?.user) return null;
      const user = response.data.data.user;
      await api.setStoredUser(user);
      return user;
    } catch {
      return null;
    }
  }

  async getSession(): Promise<{ session: { user: User } | null }> {
    const user = await api.getStoredUser();
    const token = await api.getStoredToken();
    if (user && token) {
      return { session: { user } };
    }
    return { session: null };
  }

  async refreshSession(): Promise<boolean> {
    try {
      const refreshToken = await api.getStoredRefreshToken();
      if (!refreshToken) return false;

      const response = await api.post('/api/auth/refresh', {
        refresh_token: refreshToken,
      });

      if (response.error || !response.data?.data?.token) return false;

      const { token, refresh_token, user } = response.data.data;
      await api.setAuthTokens(token, refresh_token);
      if (user) await api.setStoredUser(user);
      return true;
    } catch {
      return false;
    }
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; error: any }> {
    try {
      const response = await api.post('/api/auth/reset-password', { email });
      if (response.error) return { success: false, error: response.error };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: { message: err.message } };
    }
  }

  async resetPassword(_token: string, password: string): Promise<{ success: boolean; error: any }> {
    try {
      const response = await api.put('/api/auth/profile', { password });
      if (response.error) return { success: false, error: response.error };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: { message: err.message } };
    }
  }

  async verifyEmail(_token: string): Promise<{ success: boolean; error: any }> {
    return { success: true, error: null };
  }

  onAuthStateChange(callback: (event: string, session: { user: User } | null) => void) {
    const listener = (state: AuthState) => {
      const event = state.isAuthenticated ? 'SIGNED_IN' : 'SIGNED_OUT';
      callback(event, state.isAuthenticated ? { user: state.user! } : null);
    };
    this.listeners.push(listener);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            this.listeners = this.listeners.filter((l) => l !== listener);
          },
        },
      },
    };
  }

  private notifyListeners(state: AuthState) {
    this.listeners.forEach((l) => l(state));
  }
}

export const AuthService = new AuthenticationService();
