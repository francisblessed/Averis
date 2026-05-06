import { Switch, Route, Redirect, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { AppLayout, type NavItem } from "@/components/AppLayout";
import { Toaster } from "@/components/ui/sonner";
import {
  LayoutDashboard, Users, UserCog, BarChart3, Settings, ClipboardList,
  AlertCircle, FileText, MessageSquare, Activity, Heart, Plus, MapPin,
  BookOpen, TrendingUp, Trophy, Store, HeartHandshake, CreditCard,
  DollarSign, Package, Fingerprint, ShieldAlert, Sparkles, Compass,
  Stethoscope,
} from "lucide-react";

import Login from "@/pages/Login";
import Onboarding from "@/pages/Onboarding";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProviders from "@/pages/admin/AdminProviders";
import AdminReports from "@/pages/admin/AdminReports";
import AdminTrustSafety from "@/pages/admin/AdminTrustSafety";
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
import PatientHealthProfile from "@/pages/patient/PatientHealthProfile";
import WellnessCoach from "@/pages/patient/WellnessCoach";
import MarketplaceRegister from "@/pages/marketplace/MarketplaceRegister";
import MarketplaceOnboarding from "@/pages/marketplace/MarketplaceOnboarding";
import MarketplaceBrowse from "@/pages/marketplace/MarketplaceBrowse";
import MarketplaceDashboard from "@/pages/marketplace/MarketplaceDashboard";
import MarketplaceProviderProfile from "@/pages/marketplace/MarketplaceProviderProfile";
import MarketplaceAdminQueue from "@/pages/marketplace/MarketplaceAdminQueue";
import MarketplacePricing from "@/pages/marketplace/MarketplacePricing";
import MarketplaceBilling from "@/pages/marketplace/MarketplaceBilling";
import MyCareTeam from "@/pages/marketplace/MyCareTeam";
import PublicPricing from "@/pages/PublicPricing";
import InvestorDemo from "@/pages/InvestorDemo";
import AdminPayments from "@/pages/admin/AdminPayments";
import PatientPackages from "@/pages/patient/PatientPackages";
import NotFound from "@/pages/not-found";
import CareNavigatorDashboard from "@/pages/care-navigator/CareNavigatorDashboard";
import CareNavigatorPatient from "@/pages/care-navigator/CareNavigatorPatient";
import PatientAssessments from "@/pages/patient/PatientAssessments";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard",     href: "/",                  icon: LayoutDashboard },
  { label: "Patients",      href: "/patients",           icon: Users           },
  { label: "Providers",     href: "/providers",          icon: UserCog         },
  { label: "Marketplace",   href: "/marketplace-admin",  icon: Store           },
  { label: "Payments",      href: "/payments",           icon: DollarSign      },
  { label: "Trust & Safety",href: "/trust-safety",       icon: ShieldAlert     },
  { label: "Reports",       href: "/reports",            icon: BarChart3       },
  { label: "Settings",      href: "/settings",           icon: Settings        },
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
  { label: "Health Profile",  href: "/health-profile", icon: Fingerprint     },
  { label: "My Progress",     href: "/progress",       icon: TrendingUp      },
  { label: "Achievements",    href: "/achievements",   icon: Trophy          },
  { label: "My Wellness Map", href: "/wellness-map",   icon: Activity        },
  { label: "My Care Plan",    href: "/care-plan",      icon: Heart           },
  { label: "My Wellness Rx",  href: "/rx",             icon: FileText        },
  { label: "My Packages",     href: "/packages",       icon: Package         },
  { label: "Wellness Coach",  href: "/wellness-coach", icon: Sparkles        },
  { label: "My Journal",      href: "/journal",        icon: BookOpen        },
  { label: "My Visits",       href: "/visits",         icon: MapPin          },
  { label: "Marketplace",     href: "/marketplace",    icon: Store           },
  { label: "My Assessments",  href: "/assessments",    icon: Stethoscope     },
  { label: "My Care Team",    href: "/my-care-team",   icon: HeartHandshake  },
  { label: "Messages",        href: "/messages",       icon: MessageSquare   },
  { label: "Settings",        href: "/settings",       icon: Settings        },
];

const CARE_NAVIGATOR_NAV: NavItem[] = [
  { label: "Dashboard",     href: "/",                           icon: LayoutDashboard },
  { label: "My Patients",   href: "/care-navigator/patients",    icon: Users           },
  { label: "Messages",      href: "/messages",                   icon: MessageSquare   },
  { label: "Settings",      href: "/settings",                   icon: Settings        },
];

const MARKETPLACE_PROVIDER_NAV: NavItem[] = [
  { label: "My Dashboard",    href: "/",               icon: LayoutDashboard },
  { label: "My Application",  href: "/onboarding",     icon: ClipboardList   },
  { label: "Marketplace",     href: "/marketplace",    icon: Store           },
  { label: "Settings",        href: "/settings",       icon: Settings        },
  { label: "Billing",         href: "/billing",        icon: CreditCard      },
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
        <Route path="/pricing"          component={PublicPricing}        />
        <Route path="/demo"             component={InvestorDemo}         />
        <Route path="/onboarding"       component={Onboarding}           />
        <Route path="/marketplace/join" component={MarketplaceRegister}  />
        <Route path="/login"            component={Login}                />
        <Route><Redirect to="/login" /></Route>
      </Switch>
    );
  }

  if (user.role === "admin") {
    return (
      <AppLayout nav={ADMIN_NAV}>
        <Switch>
          <Route path="/login"><Redirect to="/" /></Route>
          <Route path="/demo"                   component={InvestorDemo}             />
          <Route path="/"                       component={AdminDashboard}           />
          <Route path="/patients"               component={ProviderPatients}         />
          <Route path="/patients/:id"           component={PatientDetail}            />
          <Route path="/providers"              component={AdminProviders}           />
          <Route path="/marketplace-admin"      component={() => <MarketplaceAdminQueue />} />
          <Route path="/marketplace/:id"        component={MarketplaceProviderProfile} />
          <Route path="/payments"               component={AdminPayments}            />
          <Route path="/trust-safety"           component={AdminTrustSafety}         />
          <Route path="/reports"                component={AdminReports}             />
          <Route path="/settings"               component={SettingsPage}             />
          <Route path="/session/:id"            component={SessionFlow}              />
          <Route path="/rx/:id"                 component={IssueRx}                 />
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
          <Route path="/demo"            component={InvestorDemo}      />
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

  if (user.role === "care_navigator") {
    return (
      <AppLayout nav={CARE_NAVIGATOR_NAV}>
        <Switch>
          <Route path="/login"><Redirect to="/" /></Route>
          <Route path="/"                              component={CareNavigatorDashboard} />
          <Route path="/care-navigator/patients/:id"   component={CareNavigatorPatient}   />
          <Route path="/care-navigator/patients"       component={CareNavigatorDashboard} />
          <Route path="/messages"                      component={PatientMessages}         />
          <Route path="/settings"                      component={SettingsPage}            />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    );
  }

  if (user.role === "marketplace_provider") {
    return (
      <Switch>
        <Route path="/login"><Redirect to="/" /></Route>
        <Route path="/marketplace/join"><Redirect to="/onboarding" /></Route>
        <Route path="/onboarding" component={MarketplaceOnboarding} />
        <Route>
          <AppLayout nav={MARKETPLACE_PROVIDER_NAV}>
            <Switch>
              <Route path="/demo"             component={InvestorDemo}             />
              <Route path="/" component={MarketplaceDashboard} />
              <Route path="/marketplace" component={MarketplaceBrowse} />
              <Route path="/marketplace/:id" component={MarketplaceProviderProfile} />
              <Route path="/settings" component={SettingsPage} />
              <Route path="/pricing" component={MarketplacePricing} />
              <Route path="/billing" component={MarketplaceBilling} />
              <Route><Redirect to="/" /></Route>
            </Switch>
          </AppLayout>
        </Route>
      </Switch>
    );
  }

  // Patient
  return (
    <AppLayout nav={PATIENT_NAV}>
      <Switch>
        <Route path="/login"><Redirect to="/" /></Route>
        <Route path="/demo"            component={InvestorDemo}          />
        <Route path="/"                component={PatientDashboard}      />
        <Route path="/health-profile"  component={PatientHealthProfile}  />
        <Route path="/wellness-map"    component={PatientWellnessMap}    />
        <Route path="/care-plan"       component={PatientCarePlan}       />
        <Route path="/rx"              component={PatientRx}             />
        <Route path="/messages"        component={PatientMessages}       />
        <Route path="/book"            component={PatientBook}           />
        <Route path="/cultural-lens"   component={PatientCulturalLens}   />
        <Route path="/progress"        component={PatientSelfTracking}   />
        <Route path="/achievements"    component={PatientAchievements}   />
        <Route path="/wellness-coach"  component={WellnessCoach}         />
        <Route path="/visits"          component={PatientVisits}         />
        <Route path="/journal"         component={PatientJournal}        />
        <Route path="/marketplace"     component={MarketplaceBrowse}     />
        <Route path="/marketplace/:id" component={MarketplaceProviderProfile} />
        <Route path="/my-care-team"    component={MyCareTeam}           />
        <Route path="/packages"        component={PatientPackages}       />
        <Route path="/packages/:id"    component={PatientPackages}       />
        <Route path="/assessments"     component={PatientAssessments}    />
        <Route path="/settings"        component={PatientSettings}       />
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
