import { Switch, Route, Redirect, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { AppLayout, type NavItem } from "@/components/AppLayout";
import { Toaster } from "@/components/ui/sonner";
import {
  LayoutDashboard, Users, UserCog, BarChart3, Settings, ClipboardList,
  AlertCircle, FileText, MessageSquare, Activity, Heart, Plus, MapPin, BookOpen, TrendingUp, Trophy,
} from "lucide-react";

import Login from "@/pages/Login";
import Onboarding from "@/pages/Onboarding";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProviders from "@/pages/admin/AdminProviders";
import AdminReports from "@/pages/admin/AdminReports";
import SettingsPage from "@/pages/Settings";
import ProviderDashboard from "@/pages/provider/ProviderDashboard";
import ProviderPatients from "@/pages/provider/ProviderPatients";
import PatientDetail from "@/pages/provider/PatientDetail";
import SessionFlow from "@/pages/provider/SessionFlow";
import NewSession from "@/pages/provider/NewSession";
import ActionRequired from "@/pages/provider/ActionRequired";
import IssueRx from "@/pages/provider/IssueRx";
import PatientDashboard from "@/pages/patient/PatientDashboard";
import PatientWellnessMap from "@/pages/patient/PatientWellnessMap";
import PatientCarePlan from "@/pages/patient/PatientCarePlan";
import PatientRx from "@/pages/patient/PatientRx";
import PatientCulturalLens from "@/pages/patient/PatientCulturalLens";
import PatientBook from "@/pages/patient/PatientBook";
import PatientMessages from "@/pages/Messages";
import PatientVisits from "@/pages/patient/PatientVisits";
import PatientJournal from "@/pages/patient/PatientJournal";
import PatientSettings from "@/pages/patient/PatientSettings";
import PatientSelfTracking from "@/pages/patient/PatientSelfTracking";
import PatientAchievements from "@/pages/patient/PatientAchievements";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard",  href: "/",          icon: LayoutDashboard },
  { label: "Patients",   href: "/patients",   icon: Users           },
  { label: "Providers",  href: "/providers",  icon: UserCog         },
  { label: "Reports",    href: "/reports",    icon: BarChart3       },
  { label: "Settings",   href: "/settings",   icon: Settings        },
];

const PROVIDER_NAV: NavItem[] = [
  { label: "Dashboard",       href: "/",               icon: LayoutDashboard },
  { label: "My Patients",     href: "/patients",        icon: Users           },
  { label: "New Session",     href: "/new-session",     icon: Plus            },
  { label: "Action Required", href: "/action-required", icon: AlertCircle     },
  { label: "Settings",        href: "/settings",        icon: Settings        },
];

const PATIENT_NAV: NavItem[] = [
  { label: "Dashboard",       href: "/",               icon: LayoutDashboard },
  { label: "My Progress",     href: "/progress",       icon: TrendingUp      },
  { label: "Achievements",    href: "/achievements",   icon: Trophy          },
  { label: "My Wellness Map", href: "/wellness-map",   icon: Activity        },
  { label: "My Care Plan",    href: "/care-plan",      icon: Heart           },
  { label: "My Wellness Rx",  href: "/rx",             icon: FileText        },
  { label: "My Journal",      href: "/journal",        icon: BookOpen        },
  { label: "My Visits",       href: "/visits",         icon: MapPin          },
  { label: "Messages",        href: "/messages",       icon: MessageSquare   },
  { label: "Settings",        href: "/settings",       icon: Settings        },
];

function ShellRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-teal border-t-transparent animate-spin" />
          Loading…
        </div>
      </div>
    );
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
          <Route path="/login"><Redirect to="/" /></Route>
          <Route path="/"             component={AdminDashboard}  />
          <Route path="/patients"     component={ProviderPatients} />
          <Route path="/patients/:id" component={PatientDetail}    />
          <Route path="/providers"    component={AdminProviders}   />
          <Route path="/reports"      component={AdminReports}     />
          <Route path="/settings"     component={SettingsPage}     />
          <Route path="/session/:id"  component={SessionFlow}      />
          <Route path="/rx/:id"       component={IssueRx}          />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    );
  }

  if (user.role === "provider") {
    return (
      <AppLayout nav={PROVIDER_NAV}>
        <Switch>
          <Route path="/login"><Redirect to="/" /></Route>
          <Route path="/"                component={ProviderDashboard} />
          <Route path="/patients"        component={ProviderPatients}  />
          <Route path="/patients/:id"    component={PatientDetail}     />
          <Route path="/new-session"     component={NewSession}        />
          <Route path="/action-required" component={ActionRequired}    />
          <Route path="/settings"        component={SettingsPage}      />
          <Route path="/session/:id"     component={SessionFlow}       />
          <Route path="/rx/:id"          component={IssueRx}           />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    );
  }

  return (
    <AppLayout nav={PATIENT_NAV}>
      <Switch>
        <Route path="/login"><Redirect to="/" /></Route>
        <Route path="/"            component={PatientDashboard}    />
        <Route path="/wellness-map" component={PatientWellnessMap} />
        <Route path="/care-plan"   component={PatientCarePlan}     />
        <Route path="/rx"          component={PatientRx}           />
        <Route path="/messages"    component={PatientMessages}     />
        <Route path="/book"        component={PatientBook}         />
        <Route path="/cultural-lens" component={PatientCulturalLens} />
        <Route path="/progress"      component={PatientSelfTracking}  />
        <Route path="/achievements" component={PatientAchievements} />
        <Route path="/visits"       component={PatientVisits}        />
        <Route path="/journal"     component={PatientJournal}      />
        <Route path="/settings"    component={PatientSettings}     />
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
