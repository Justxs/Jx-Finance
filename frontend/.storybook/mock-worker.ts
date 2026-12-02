import { RequestHandler, isCommonAssetRequest } from "msw";
import type { SetupWorker } from "msw/browser";
import { HttpNetworkFrame } from "msw/experimental";
import { isRecord } from "../src/lib/utils";

const WORKER_URL = "/mockServiceWorker.js";
const CONTROLLER_WAIT_MS = 3000;
const WORKER_START_WAIT_MS = 3000;
const WORKER_START_ATTEMPTS = 3;
const STORYBOOK_REQUEST =
  /\.eot$|\.mdx$|sb-common-assets|__webpack_hmr|iframe\.html|sb-vite|@vite|@react-refresh|\/virtual:|\.stories\./;

export function warnAboutUnhandledRequest({
  frame,
  defaults,
}: {
  frame: unknown;
  defaults: { warn: () => void };
}) {
  if (!(frame instanceof HttpNetworkFrame)) {
    return;
  }
  const { request } = frame.data;
  if (isCommonAssetRequest(request) || STORYBOOK_REQUEST.test(request.url)) {
    return;
  }
  defaults.warn();
}

function waitForController() {
  if (navigator.serviceWorker.controller) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, CONTROLLER_WAIT_MS);
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

function settlesWithin(task: Promise<unknown>, ms: number) {
  return Promise.race([
    task.then(() => true),
    new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(false), ms);
    }),
  ]);
}

async function startMockWorker(): Promise<SetupWorker> {
  const { setupWorker } = await import("msw/browser");
  await navigator.serviceWorker.register(WORKER_URL);
  await settlesWithin(navigator.serviceWorker.ready, WORKER_START_WAIT_MS);
  await waitForController();
  const worker = setupWorker();
  const options = {
    quiet: true,
    serviceWorker: { url: WORKER_URL },
    onUnhandledFrame: warnAboutUnhandledRequest,
  };

  async function attemptStart(attempt: number): Promise<typeof worker> {
    if (await settlesWithin(worker.start(options), WORKER_START_WAIT_MS)) {
      return worker;
    }
    if (attempt >= WORKER_START_ATTEMPTS) {
      throw new Error("The mock service worker did not start.");
    }
    console.warn(`[storybook] mock worker start attempt ${attempt} timed out`);
    await worker.stop();
    return attemptStart(attempt + 1);
  }

  return attemptStart(1);
}

let mockWorker: Promise<SetupWorker> | undefined;

export function storyHandlers(parameter: unknown): RequestHandler[] {
  const source = isRecord(parameter) && !Array.isArray(parameter) ? parameter.handlers : parameter;
  let lists: unknown[] = [];
  if (Array.isArray(source)) {
    lists = source;
  } else if (isRecord(source)) {
    lists = Object.values(source);
  }
  return lists.flat().filter((handler) => handler instanceof RequestHandler);
}

export async function mockWorkerLoader(context: { parameters: { msw?: unknown } }) {
  mockWorker ??= startMockWorker();
  const worker = await mockWorker;
  worker.resetHandlers();
  worker.use(...storyHandlers(context.parameters.msw));
  return {};
}
