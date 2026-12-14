import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vite-plus/test";
import { i18n } from "@/lib/i18n";
import { installNodeFormData, installResizeObserverStub, installScrollStub } from "./polyfills";

installScrollStub();
installResizeObserverStub();
await installNodeFormData();

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await i18n.changeLanguage("en");
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-palette");
  document.documentElement.removeAttribute("data-font");
  document.documentElement.removeAttribute("data-text-size");
});
