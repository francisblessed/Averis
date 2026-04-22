import { Switch, Route, Redirect, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { AppLayout, type NavItem } from "@/components/AppLayout";
import { Toaster } from "@/components/ui/toaster";
import {
  LayoutDashboard, Users, UserCog, FileText, ClipboardList, Calendar,
  MessageSquare, Heart, Activity, Globe,
} from "lucide-react";

import Login from "@/pages/Login";
import Onboarding from "@/pages/Onboarding";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProviders from "@/pages/admin/AdminProviders";
import ProviderDashboard from "@/pages/provider/ProviderDashboard";
import ProviderPatients from "@/pages/provider/ProviderPatients";
import PatientDetail from "@/pages/provider/PatientDetail";
import SessionFlow from "@/pages/provider/SessionFlow";
import IssueRx from "@/pages/provider/IssueRx";
import PatientDashboard from "@/pages/patient/PatientDashboard";
import PatientWellnessMap from "@/pages/patient/PatientWellnessMap";
import PatientCarePlan from "@/pages/patient/PatientCarePlan";
import PatientRx from "@/pages/patient/PatientRx";
import PatientCulturalLens from "@/pages/patient/PatientCulturalLens";
import PatientBook from "@/pages/patient/PatientBook";
import PatientMessages from "@/pages/Messages";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Patients", href: "/patients", icon: Users },
  { label: "Providers", href: "/providers", icon: UserCog },
];
const PROVIDER_NAV: NavItem[] = [
  { label: "Today", href: "/", icon: LayoutDashboard },
  { label: "Patients", href: "/patients", icon: Users },
];
const PATIENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Wellness Map", href: "/wellness-map", icon: Activity },
  { label: "Care Plan", href: "/care-plan", icon: Heart },
  { label: "Wellness Rx", href: "/rx", icon: FileText },
  { label: "Cultural Lens", href: "/cultural-lens", icon: Globe },
  { label: "Messages", href: "/messages", icon: MessageSquare },
  { label: "Book a visit", href: "/book", icon: Calendar },
];

function ShellRoutes() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>;
  }
  if (!user) {
    return (
      <Switch>
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/login" component={Login} />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    );
  }

  if (user.role === "admin") {
    return (
      <AppLayout nav={ADMIN_NAV}>
        <Switch>
          <Route path="/" component={AdminDashboard} />
          <Route path="/patients" component={ProviderPatients} />
          <Route path="/patients/:id" component={PatientDetail} />
          <Route path="/providers" component={AdminProviders} />
          <Route path="/session/:id" component={SessionFlow} />
          <Route path="/rx/:id" component={IssueRx} />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    );
  }

  if (user.role === "provider") {
    return (
      <AppLayout nav={PROVIDER_NAV}>
        <Switch>
          <Route path="/" component={ProviderDashboard} />
          <Route path="/patients" component={ProviderPatients} />
          <Route path="/patients/:id" component={PatientDetail} />
          <Route path="/session/:id" component={SessionFlow} />
          <Route path="/rx/:id" component={IssueRx} />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    );
  }

  // patient
  return (
    <AppLayout nav={PATIENT_NAV}>
      <Switch>
        <Route path="/" component={PatientDashboard} />
        <Route path="/wellness-map" component={PatientWellnessMap} />
        <Route path="/care-plan" component={PatientCarePlan} />
        <Route path="/rx" component={PatientRx} />
        <Route path="/cultural-lens" component={PatientCulturalLens} />
        <Route path="/messages" component={PatientMessages} />
        <Route path="/book" component={PatientBook} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WouterRouter base={base}>
          <ShellRoutes />
          <Toaster />
        </WouterRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
