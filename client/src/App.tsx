import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Unsubscribe from "./pages/Unsubscribe";
import EmailUpdates from "./pages/EmailUpdates";
import Confirm from "./pages/Confirm";
import Feedback from "./pages/Feedback";
import ItsYourTurn from "./pages/ItsYourTurn";
function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/its-your-turn"} component={ItsYourTurn} />
      {/* Owner-only. Dashboard itself gates on auth + admin role. */}
      <Route path={"/dashboard"} component={Dashboard} />
      {/* Public on purpose: reached from an email footer, no login. */}
      <Route path={"/unsubscribe"} component={Unsubscribe} />
      {/* Public on purpose: reached from the double opt-in confirmation email, no login. */}
      <Route path={"/email-updates"} component={EmailUpdates} />
      <Route path={"/confirm"} component={Confirm} />
      {/* Public attendee feedback survey; no account is required. */}
      <Route path={"/feedback"} component={Feedback} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}
// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook
function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
export default App;
