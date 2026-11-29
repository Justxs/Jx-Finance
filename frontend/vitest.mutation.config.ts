import { mergeConfig } from "vite-plus";
import config from "./vitest.config.ts";

export default mergeConfig(config, { test: { project: ["unit", "dom"] } });
