import { it } from "vite-plus/test";
import { storyTests } from "./story-runner";

for (const { name, skip, run } of await storyTests(4)) {
  it(name, { skip }, run);
}
