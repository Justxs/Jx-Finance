import { expect } from "vite-plus/test";

await import("storybook/test");

Object.defineProperty(globalThis, Symbol.for("expect-global"), {
  configurable: true,
  writable: true,
  value: expect,
});
