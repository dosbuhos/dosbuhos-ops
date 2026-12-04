import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import HomePage from "@/pages/home";
import WinePage from "@/pages/wine";
import ServicePage from "@/pages/service";
import TableReadingPage from "@/pages/table-reading";
import PairingsPage from "@/pages/pairings";
import PracticePage from "@/pages/practice";
import ResourcesPage from "@/pages/resources";
import ProfilePage from "@/pages/profile";
import AdminPage from "@/pages/admin";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 2 * 60 * 1000,
    },
  },
});

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function AppRouter() {
  return (
    <>
      <ScrollToTop />
      <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/registro" component={LoginPage} />
      <Route path="/wine">
        <ProtectedLayout><WinePage /></ProtectedLayout>
      </Route>
      <Route path="/service">
        <ProtectedLayout><ServicePage /></ProtectedLayout>
      </Route>
      <Route path="/table-reading">
        <ProtectedLayout><TableReadingPage /></ProtectedLayout>
      </Route>
      <Route path="/pairings">
        <ProtectedLayout><PairingsPage /></ProtectedLayout>
      </Route>
      <Route path="/practice">
        <ProtectedLayout><PracticePage /></ProtectedLayout>
      </Route>
      <Route path="/resources">
        <ProtectedLayout><ResourcesPage /></ProtectedLayout>
      </Route>
      <Route path="/perfil">
        <ProtectedLayout><ProfilePage /></ProtectedLayout>
      </Route>
      <Route path="/admin">
        <ProtectedRoute>
          <ProtectedRoute adminOnly>
            <Layout><AdminPage /></Layout>
          </ProtectedRoute>
        </ProtectedRoute>
      </Route>
      <Route path="/">
        <ProtectedLayout><HomePage /></ProtectedLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
