import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { wakeServices } from "./api.js";

// Start waking the backend and ML service right away (they sleep when idle
// on Render Free), so they are ready by the time the user sends a prompt.
wakeServices();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
