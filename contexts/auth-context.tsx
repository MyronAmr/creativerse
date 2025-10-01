'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from '@/lib/types';
import { getUserByEmail, createUser } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/lib/supabase';
import type { AuthError, User as AuthUser } from '@supabase/supabase-js';

type AuthContextType = {
  user: User | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<User | null>;
  logout: () => void;
  signup: (name: string, email: string, password?: string) => Promise<User | null>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to handle fetching or creating a user profile
async function getOrCreateUserProfile(authUser: AuthUser): Promise<User | null> {
    if (!authUser.email) return null;

    let profile = await getUserByEmail(authUser.email);
    
    // If no profile exists, create one. This is crucial for first-time social logins.
    if (!profile) {
        console.log(`No profile found for ${authUser.email}, creating one.`);
        const newUser = {
            id: authUser.id,
            email: authUser.email,
            name: authUser.user_metadata?.name || authUser.user_metadata?.full_name || 'New User',
            avatar: authUser.user_metadata?.avatar_url || '',
        };
        try {
            profile = await createUser(newUser);
        } catch (creationError) {
            console.error("Failed to create user profile:", creationError);
            return null;
        }
    }

    return profile;
}


export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;

        if (session?.user) {
            const profile = await getOrCreateUserProfile(session.user);
            setUser(profile);
        } else {
            setUser(null);
        }
        setIsLoading(false);
      }
    );

    return () => {
        isMounted = false;
        authListener.subscription.unsubscribe();
    }
  }, []);

  const login = async (email: string, password?: string): Promise<User | null> => {
    if (!password) throw new Error("Password is required to log in.");
    setIsLoading(true);
    try {
        const { data, error } = await supabase.auth.signInWithPassword({ 
            email, 
            password, 
        });
        if (error) throw error;
        if (!data.user) throw new Error("Login failed, no user returned.");
        
        const profile = await getOrCreateUserProfile(data.user);
        setUser(profile);
        return profile;

    } catch(error: any) {
        console.error("Login failed:", error);
        throw new Error(error.message || "Invalid credentials.");
    } finally {
        setIsLoading(false);
    }
  };

  const signup = async (name: string, email: string, password?: string): Promise<User | null> => {
    if (!password) throw new Error("Password is required to sign up.");
    setIsLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name,
            full_name: name,
          }
        }
      });

      if (authError) {
        if (authError.message.includes("User already registered")) {
            throw new Error("A user with this email is already registered. Please try logging in.");
        }
        throw authError;
      }
      
      if (!data.user) {
        throw new Error("Signup successful but no user returned from Supabase Auth.");
      }
      
      // After signing up in auth, we explicitly create the profile in our public table.
      const newProfile = await createUser({ id: data.user.id, name, email });
      setUser(newProfile);
      return newProfile;

    } catch (error: any) {
      console.error('Signup failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    // Redirect to home and reload to ensure a clean state
    window.location.href = '/'; 
  };

  return (
    <AuthContext.Provider value={{ user, setUser, isAuthenticated: !!user, isLoading, login, logout, signup }}>
      {isLoading ? (
          <div className="w-full h-screen flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                      <Skeleton className="h-4 w-[250px]" />
                      <Skeleton className="h-4 w-[200px]" />
                  </div>
              </div>
          </div>
      ) : children }
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
