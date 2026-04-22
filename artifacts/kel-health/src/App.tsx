import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Welcome from "@/pages/Welcome";
import { ProviderLayout } from "@/components/layouts/ProviderLayout";
import { PatientLayout } from "@/components/layouts/PatientLayout";
import ProviderDashboard from "@/pages/provider/Dashboard";
import Patients from "@/pages/provider/Patients";
import PatientDetail from "@/pages/provider/PatientDetail";
import SessionFlow from "@/pages/provider/Session";
import IssueRx from "@/pages/provider/IssueRx";
import CulturalLens from "@/pages/provider/CulturalLens";
import Onboarding from "@/pages/provider/Onboarding";
import PatientDashboard from "@/pages/patient/Dashboard";
import WellnessMap from "@/pages/patient/WellnessMap";
import CarePlan from "@/pages/patient/CarePlan";
import PatientWellnessRx from "@/pages/patient/WellnessRx";
import Journey from "@/pages/patient/Journey";
import About from "@/pages/patient/About";
import Book from "@/pages/patient/Book";

const queryClient = new QueryClient();

const wrapProvider = (Component: React.ComponentType<any>) => (props: any) => (
  <ProviderLayout><Component {...props} /></ProviderLayout>
);
const wrapPatient = (Component: React.ComponentType<any>) => (props: any) => (
  <PatientLayout><Component {...props} /></PatientLayout>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={Welcome} />

      <Route path="/provider" component={wrapProvider(ProviderDashboard)} />
      <Route path="/provider/patients" component={wrapProvider(Patients)} />
      <Route path="/provider/patients/:id" component={wrapProvider(PatientDetail)} />
      <Route path="/provider/patients/:id/session" component={wrapProvider(SessionFlow)} />
      <Route path="/provider/patients/:id/wellness-rx" component={wrapProvider(IssueRx)} />
      <Route path="/provider/cultural-lens" component={wrapProvider(CulturalLens)} />
      <Route path="/provider/onboarding" component={wrapProvider(Onboarding)} />

      <Route path="/patient" component={wrapPatient(PatientDashboard)} />
      <Route path="/patient/wellness-map" component={wrapPatient(WellnessMap)} />
      <Route path="/patient/care-plan" component={wrapPatient(CarePlan)} />
      <Route path="/patient/wellness-rx" component={wrapPatient(PatientWellnessRx)} />
      <Route path="/patient/journey" component={wrapPatient(Journey)} />
      <Route path="/patient/about" component={wrapPatient(About)} />
      <Route path="/patient/book" component={wrapPatient(Book)} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
