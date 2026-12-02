import preview from "#.storybook/preview";
import { ApiError } from "@/api/client";
import { withWidth } from "@/storybook/decorators";
import { FormError } from "./form-error";

const meta = preview.meta({
  title: "Components/FormError",
  component: FormError,
  decorators: [withWidth("column")],
});

export const WithDetail = meta.story({
  args: {
    error: new ApiError({
      status: 400,
      title: "Validation failed",
      detail: "This would sell more than was held on that date; short positions are not supported.",
    }),
  },
});

export const SeveralFields = meta.story({
  args: {
    error: new ApiError({
      status: 400,
      title: "Validation failed",
      errors: [
        { name: "amount", reason: "Amount must be a decimal greater than 0." },
        { name: "date", reason: "Date is required." },
      ],
    }),
  },
});

export const UnknownError = meta.story({
  args: { error: new TypeError("offline") },
});

export const PlainMessage = meta.story({
  args: {
    message: "The bill changed since this form opened. Close it and try again.",
  },
});

export const NoError = meta.story({ args: { error: null } });
