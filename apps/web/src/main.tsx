import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import DateFilterProvider from "./components/providers/date-filter-provider";
import PlatformLoader from "./components/PlatformLoader";
import "./styles.css";

const root = createRoot(document.getElementById("root")!);

root.render(
  <StrictMode>
    <DateFilterProvider>
      <PlatformLoader />
      <App />
    </DateFilterProvider>
  </StrictMode>,
);
