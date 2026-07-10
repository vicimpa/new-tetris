import { createRoot } from "react-dom/client";
import { App } from "./app";
import { find } from "&utils/dom";

const app = find('#app') as HTMLDivElement;

createRoot(app)
  .render(<App />);
