import { composeStories, setProjectAnnotations } from "@storybook/tanstack-react";
import * as tanstackAnnotations from "@storybook/tanstack-react/preview";
import { setupServer } from "msw/node";
import { composeStory } from "storybook/preview-api";
import { afterAll, afterEach, beforeAll, describe, it } from "vite-plus/test";
import { resetPreferences } from "@/test/preferences";
import {
  mockWorkerLoader,
  storyHandlers,
  warnAboutUnhandledRequest,
} from "../../../.storybook/mock-worker";
import preview from "../../../.storybook/preview";
import { type AccessibilityParameters, expectNoAccessibilityViolations } from "./accessibility";

export type StoryModule = Parameters<typeof composeStories>[0];

interface ComposedStory {
  storyName: string;
  tags: string[];
  parameters: { a11y?: AccessibilityParameters };
  run: () => Promise<void>;
  load: () => Promise<void>;
}

export interface StoryFile {
  path: string;
  load: () => Promise<StoryModule>;
}

const BROWSER_ONLY_TAG = "browser-only";

const server = setupServer();
const teardownStory = composeStory({}, { title: "Teardown", render: () => null }, {}, {});

function mockServerLoader(context: { parameters: { msw?: unknown } }) {
  server.resetHandlers();
  const handlers = storyHandlers(context.parameters.msw);
  if (handlers.length > 0) {
    server.use(...handlers);
  }
  return Promise.resolve({});
}

const annotations = setProjectAnnotations([
  tanstackAnnotations,
  {
    ...preview.input,
    loaders: [preview.input.loaders ?? []]
      .flat()
      .map((loader) => (loader === mockWorkerLoader ? mockServerLoader : loader)),
  },
]);

function isComposedStory(value: unknown): value is ComposedStory {
  if (typeof value !== "function" && (typeof value !== "object" || value === null)) {
    return false;
  }
  return "storyName" in value && "run" in value && "load" in value;
}

function composedStory(value: unknown): ComposedStory {
  if (!isComposedStory(value)) {
    throw new TypeError("expected a composed story");
  }
  return value;
}

async function composeFile({ path, load }: StoryFile) {
  const composed: unknown[] = Object.values(composeStories(await load()));
  return { path, stories: composed.map(composedStory) };
}

export async function registerStoryTests(storyFiles: readonly StoryFile[]) {
  const files = await Promise.all(storyFiles.map(composeFile));

  beforeAll(async () => {
    server.listen({ onUnhandledFrame: warnAboutUnhandledRequest });
    await annotations.beforeAll?.();
  });

  afterEach(async () => {
    await teardownStory.load();
    server.resetHandlers();
    resetPreferences();
  });

  afterAll(async () => {
    await teardownStory.load();
    server.close();
  });

  for (const { path, stories } of files) {
    describe(path.replace(/^\/src\//u, ""), () => {
      for (const story of stories) {
        it.skipIf(story.tags.includes(BROWSER_ONLY_TAG))(story.storyName, async () => {
          await story.run();
          await expectNoAccessibilityViolations(story.parameters.a11y);
        });
      }
    });
  }
}
