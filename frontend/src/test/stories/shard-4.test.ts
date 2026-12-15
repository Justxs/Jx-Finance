import { it } from "vite-plus/test";
import { storyTests } from "./story-runner";

for (const { name, skip, run } of await storyTests(3)) {
  it(name, { skip }, run);
}
