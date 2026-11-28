import { createRoot } from "react-dom/client";
import { App } from "./app";
import { find } from "&utils/dom";
import { bindAudio } from "&sound";

const app = find('#app') as HTMLDivElement;
bindAudio();

createRoot(app)
  .render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(error => {
    console.error('Offline setup failed', error);
  });
}
