import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { CartProvider } from "@/hooks/use-cart";
import { MainLayout } from "@/components/layout/main-layout";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Suspense, lazy, useEffect } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

// Lazy load pages
const ProductsPage = lazy(() => import("@/pages/products"));
const ProductDetailPage = lazy(() => import("@/pages/product-detail"));
const CartPage = lazy(() => import("@/pages/cart"));
const CheckoutPage = lazy(() => import("@/pages/checkout"));
const MyOrdersPage = lazy(() => import("@/pages/my-orders"));
const OrderDetailPage = lazy(() => import("@/pages/order-detail"));
const AccountPage = lazy(() => import("@/pages/account"));
const LoginPage = lazy(() => import("@/pages/login"));
const RegisterPage = lazy(() => import("@/pages/register"));
const AdminDashboardPage = lazy(() => import("@/pages/admin/dashboard"));
const AdminProductsPage = lazy(() => import("@/pages/admin/products"));
const AdminOrdersPage = lazy(() => import("@/pages/admin/orders"));
const AdminUsersPage = lazy(() => import("@/pages/admin/users"));
const NotFound = lazy(() => import("@/pages/not-found"));

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: any }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return <div className="p-8 flex justify-center">Loading...</div>;
  if (!user) return <Redirect to="/login" />;
  
  return <Component />;
}

function AdminRoute({ component: Component }: { component: any }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return <div className="p-8 flex justify-center">Loading...</div>;
  if (!user) return <Redirect to="/login" />;
  if (user.role !== "admin") return <Redirect to="/" />;
  
  return (
    <AdminLayout>
      <Component />
    </AdminLayout>
  );
}

function StoreRoute({ component: Component }: { component: any }) {
  return (
    <MainLayout>
      <Component />
    </MainLayout>
  );
}

function Router() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
      <Switch>
        <Route path="/" component={() => <StoreRoute component={ProductsPage} />} />
        <Route path="/products/:id" component={() => <StoreRoute component={ProductDetailPage} />} />
        <Route path="/cart" component={() => <StoreRoute component={CartPage} />} />
        <Route path="/login" component={() => <StoreRoute component={LoginPage} />} />
        <Route path="/register" component={() => <StoreRoute component={RegisterPage} />} />
        
        <Route path="/checkout" component={() => <StoreRoute component={() => <ProtectedRoute component={CheckoutPage} />} />} />
        <Route path="/orders" component={() => <StoreRoute component={() => <ProtectedRoute component={MyOrdersPage} />} />} />
        <Route path="/orders/:id" component={() => <StoreRoute component={() => <ProtectedRoute component={OrderDetailPage} />} />} />
        <Route path="/account" component={() => <StoreRoute component={() => <ProtectedRoute component={AccountPage} />} />} />
        
        <Route path="/admin" component={() => <AdminRoute component={AdminDashboardPage} />} />
        <Route path="/admin/products" component={() => <AdminRoute component={AdminProductsPage} />} />
        <Route path="/admin/orders" component={() => <AdminRoute component={AdminOrdersPage} />} />
        <Route path="/admin/users" component={() => <AdminRoute component={AdminUsersPage} />} />
        
        <Route component={() => <StoreRoute component={NotFound} />} />
      </Switch>
    </Suspense>
  );
}

function App() {
  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem("token"));
    return () => setAuthTokenGetter(null);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <CartProvider>
              <Router />
            </CartProvider>
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;