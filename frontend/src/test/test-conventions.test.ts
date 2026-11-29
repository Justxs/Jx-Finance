import { globSync, readFileSync } from "node:fs";
import { parseSync } from "vite-plus";
import { expect, test } from "vite-plus/test";

const TESTS = ["src/**/*.test.ts", "src/**/*.test.tsx"];
const SHARED = ["src/test/**/*.{ts,tsx}", "src/storybook/**/*.{ts,tsx}"];

interface Helper {
  file: string;
  name: string;
  shape: string;
  exported: boolean;
}

function topLevelFunctions(file: string): Helper[] {
  return parseSync(file, readFileSync(file, "utf8")).program.body.flatMap((statement) => {
    const exported = statement.type === "ExportNamedDeclaration";
    const node = exported ? statement.declaration : statement;
    if (node?.type !== "FunctionDeclaration" || !node.id) {
      return [];
    }
    const shape = JSON.stringify(node, (key, value: unknown) =>
      key === "start" || key === "end" || typeof value === "bigint" ? undefined : value,
    );
    return [{ file, name: node.id.name, shape, exported }];
  });
}

const testFiles = globSync(TESTS);
const sharedFiles = globSync(SHARED).filter((file) => !testFiles.includes(file));
const helpers = [...testFiles, ...sharedFiles].flatMap(topLevelFunctions);

test("no two files declare the same helper; keep one in src/test or src/storybook and import it", () => {
  const byShape = Map.groupBy(helpers, (helper) => helper.shape);
  const copies = [...byShape.values()]
    .map((group) => [...new Set(group.map((helper) => helper.file))])
    .filter((files) => files.length > 1);
  expect(copies).toEqual([]);
});

test("a test file never redeclares a shared helper under its name", () => {
  const shared = new Set(
    helpers
      .filter((helper) => helper.exported && sharedFiles.includes(helper.file))
      .map((helper) => helper.name),
  );
  const redeclared = helpers
    .filter((helper) => testFiles.includes(helper.file) && shared.has(helper.name))
    .map((helper) => `${helper.file}: ${helper.name}`);
  expect(redeclared).toEqual([]);
});
