import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope/index.css";
import "../src/style.css";
import { Landing } from "./Landing";

createRoot(document.getElementById("root")!).render(<Landing />);
