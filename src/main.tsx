import { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AppProvider } from "./lib/context";
import "./styles.css";
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Personal data never sent to an error service. */
  }
  render() {
    return this.state.failed ? (
      <div className="page">
        <h1>StrikeOps could not display this view.</h1>
        <p>
          Saved personal data has not been deleted. Reload to try again. Check
          official sources directly for emergency information.
        </p>
        <button className="button" onClick={() => location.reload()}>
          Reload
        </button>
        <p>
          <a href="https://www.emergency.vic.gov.au/">Open VicEmergency</a>
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <AppProvider>
      <App />
    </AppProvider>
  </ErrorBoundary>,
);
