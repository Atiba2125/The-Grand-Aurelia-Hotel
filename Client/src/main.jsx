import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import AuthProvider from "./hooks/AuthContext";
import "./index.css";

// Restore saved light/dark theme immediately
if (localStorage.getItem("theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
