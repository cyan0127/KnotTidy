import "./styles.css";
import { startApp } from "./app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) {
  throw new Error("KnotTidy root element is missing");
}

void startApp(root);
