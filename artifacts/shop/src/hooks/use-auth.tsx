import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useLocation } from "wouter";
import { 
  User, 
  LoginRequest, 
  RegisterRequest,
  useLogin,
  useRegister,
  useGetMe,
  getGetMeQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  
  const { data: meData, isLoading, refetch } = useGetMe({
    query: {
      enabled: !!token,
      queryKey: getGetMeQueryKey()
    }
  });

  useEffect(() => {
    if (meData) {
      setUser(meData);
      localStorage.setItem("user", JSON.stringify(meData));
    }
  }, [meData]);

  const login = async (data: LoginRequest) => {
    try {
      const res = await loginMutation.mutateAsync({ data });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem("token", res.token);
      localStorage.setItem("user", JSON.stringify(res.user));
      toast({ title: "Welcome back", description: "Successfully logged in." });
    } catch (error: any) {
      toast({ 
        title: "Login failed", 
        description: error?.message || "Invalid credentials",
        variant: "destructive"
      });
      throw error;
    }
  };

  const register = async (data: RegisterRequest) => {
    try {
      const res = await registerMutation.mutateAsync({ data });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem("token", res.token);
      localStorage.setItem("user", JSON.stringify(res.user));
      toast({ title: "Account created", description: "Welcome to Shop OMS." });
    } catch (error: any) {
      toast({ 
        title: "Registration failed", 
        description: error?.message || "Could not create account",
        variant: "destructive"
      });
      throw error;
    }
  };

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    queryClient.clear();
    setLocation("/");
    toast({ title: "Logged out", description: "You have been logged out." });
  }, [queryClient, setLocation, toast]);

  const refreshUser = async () => {
    if (token) {
      await refetch();
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}