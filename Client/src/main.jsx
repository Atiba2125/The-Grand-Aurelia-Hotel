import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import AuthProvider from "./hooks/AuthContext";
import SiteProvider from "./hooks/SiteContext";
import "./index.css";

// Restore saved light/dark theme immediately
if (localStorage.getItem("theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <SiteProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </SiteProvider>
  </BrowserRouter>
);
