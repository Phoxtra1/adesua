import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

// Register Service Worker for full offline PWA app shell availability
if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        console.log("Adesua PWA ServiceWorker registered: ", reg.scope);
      })
      .catch((err) => {
        console.warn("Adesua PWA ServiceWorker registration failed: ", err);
      });
  });
}
