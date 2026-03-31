import { supabase, isSupabaseConfigured } from '../lib/supabase';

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

const NETWORK_ERROR_MESSAGE =
  'Unable to reach Supabase. Check internet and EXPO_PUBLIC_SUPABASE_URL/EXPO_PUBLIC_SUPABASE_ANON_KEY in .env, then restart Expo.';

class AuthenticationService {
  private listeners: ((state: AuthState) => void)[] = [];

  constructor() {
    this.initializeFromStorage();
    supabase.auth.onAuthStateChange((_event, session) => {
      this.notifyListeners({
        user: session?.user ?? null,
        isAuthenticated: !!session?.user,
        isLoading: false,
      });
    });
  }

  private async initializeFromStorage() {
    try {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;
      this.notifyListeners({
        user,
        isAuthenticated: !!user,
        isLoading: false,
      });
    } catch (error) {
      console.error('Error initializing auth:', error);
    }
  }

  async signUp(data: SignUpData): Promise<{ user: User | null; error: any }> {
    if (!isSupabaseConfigured) {
      return {
        user: null,
        error: { message: 'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.' },
      };
    }

    try {
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.name,
          },
        },
      });

      if (error) {
        return { user: null, error };
      }

      const user = signUpData.user ?? null;
      const sessionUser = signUpData.session?.user ?? null;

      if (sessionUser) {
        this.notifyListeners({
          user: sessionUser,
          isAuthenticated: true,
          isLoading: false,
        });
      }

      return { user, error: null };
    } catch (error: any) {
      if (error?.message?.includes('Network request failed')) {
        return { user: null, error: { message: NETWORK_ERROR_MESSAGE } };
      }
      return { user: null, error };
    }
  }

  async signIn(data: SignInData): Promise<{ user: User | null; error: any }> {
    if (!isSupabaseConfigured) {
      return {
        user: null,
        error: { message: 'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.' },
      };
    }

    try {
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        return { user: null, error };
      }

      const user = signInData.user ?? null;

      if (user) {
        this.notifyListeners({
          user,
          isAuthenticated: true,
          isLoading: false,
        });
      }

      return { user, error: null };
    } catch (error: any) {
      if (error?.message?.includes('Network request failed')) {
        return { user: null, error: { message: NETWORK_ERROR_MESSAGE } };
      }
      return { user: null, error };
    }
  }

  async signOut(): Promise<{ error: any }> {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      this.notifyListeners({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }

    return { error: null };
  }

  async getUser(): Promise<User | null> {
    try {
      const { data } = await supabase.auth.getUser();
      return data.user ?? null;
    } catch (error) {
      try {
        const { data } = await supabase.auth.getSession();
        return (data.session?.user as User) ?? null;
      } catch {
        console.error('Error getting user:', error);
        return null;
      }
    }
  }

  async getSession(): Promise<{ session: { user: User } | null }> {
    try {
      const { data } = await supabase.auth.getSession();
      return { session: data.session ? { user: data.session.user as User } : null };
    } catch (error) {
      console.error('Error getting session:', error);
      return { session: null };
    }
  }

  async refreshSession(): Promise<boolean> {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        return false;
      }
      return !!data.session;
    } catch (error) {
      console.error('Error refreshing session:', error);
      return false;
    }
  }

  async verifyEmail(token: string): Promise<{ success: boolean; error: any }> {
    return { success: true, error: null };
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; error: any }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) {
        return { success: false, error };
      }
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
  }

  async resetPassword(token: string, password: string): Promise<{ success: boolean; error: any }> {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return { success: false, error };
      }
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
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
    this.listeners.forEach((listener) => listener(state));
  }
}

export const AuthService = new AuthenticationService();
