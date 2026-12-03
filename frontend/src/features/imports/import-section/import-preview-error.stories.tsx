import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { ApiError } from "@/api/client";
import { withWidth } from "@/storybook/decorators";
import { importFormatProblem, serverErrorProblem } from "@/storybook/fixtures";
import { ImportPreviewError } from "./import-preview-error";

const meta = preview.meta({
  title: "Features/Imports/ImportPreviewError",
  component: ImportPreviewError,
  args: {
    error: new ApiError({ status: 400, detail: importFormatProblem.detail }),
    format: "swedbankCsv",
  },
  decorators: [withWidth("panel")],
});

export const WrongFormat = meta.story();

export const WrongXmlFormat = meta.story({ args: { format: "camt053" } });

export const NoStatementForAccount = meta.story({
  args: {
    format: "camt053",
    error: new ApiError({
      status: 400,
      errors: [
        {
          name: "generalErrors",
          reason: "LT647044001231465456, LT307044060001234567",
          code: "import.noStatementForAccount",
        },
      ],
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "LT647044001231465456, LT307044060001234567",
    );
  },
});

export const FileRejected = meta.story({
  args: {
    error: new ApiError({
      status: 400,
      errors: [
        {
          name: "file",
          reason:
            "Choose a non-empty file, at most 5 MB for a CSV statement or 20 MB for an XML statement.",
        },
      ],
    }),
  },
});

export const ServerError = meta.story({
  args: {
    error: new ApiError({ status: 500, title: serverErrorProblem.title }),
  },
});
