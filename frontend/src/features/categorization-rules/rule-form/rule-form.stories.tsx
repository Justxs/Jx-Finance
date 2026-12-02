import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import {
  getCreateCategorizationRuleMockHandler,
  getTestCategorizationRuleMockHandler,
} from "@/api/generated/categorization-rules/categorization-rules.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  categories,
  categorizationRules,
  ruleTestAmountOnly,
  ruleTestNoMatch,
  tags,
} from "@/storybook/fixtures";
import { errorHandlers, failWithStatus, pending, withHandlers } from "@/storybook/handlers";
import { RuleForm } from "./rule-form";

const meta = preview.meta({
  title: "Features/CategorizationRules/RuleForm",
  component: RuleForm,
  args: {
    accounts,
    categories,
    tags,
    onClose: fn(),
  },
  decorators: [withWidth("panel")],
});

export const Default = meta.story();

export const Editing = meta.story({
  args: { initial: categorizationRules[1] },
});

export const TagOnlyRule = meta.story({
  args: { initial: categorizationRules[4] },
});

export const NoTagsYet = meta.story({ args: { tags: [] } });

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const NameIsRequired = meta.story({
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText(/^(name|pavadinimas)$/i);
    await userEvent.type(name, "x");
    await userEvent.clear(name);
    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
  },
});

export const SampleMatches = meta.story({
  args: { initial: categorizationRules[0] },
  play: async ({ canvas }) => {
    await fireEvent.change(
      await canvas.findByLabelText(/sample description|pavyzdinis paaiškinimas/i),
      { target: { value: "Pirkinys MAXIMA X-123" } },
    );
    await userEvent.click(canvas.getByRole("button", { name: /^(try it|išbandyti)$/i }));
    await expect(
      await canvas.findByText(/would set|nustatytų/i, { selector: "p" }),
    ).toBeInTheDocument();
  },
});

export const SampleDoesNotMatch = meta.story({
  args: { initial: categorizationRules[0] },
  parameters: withHandlers(getTestCategorizationRuleMockHandler(ruleTestNoMatch)),
  play: async ({ canvas }) => {
    await fireEvent.change(
      await canvas.findByLabelText(/sample description|pavyzdinis paaiškinimas/i),
      { target: { value: "LIDL ZIRMUNU" } },
    );
    await userEvent.click(canvas.getByRole("button", { name: /^(try it|išbandyti)$/i }));
    await expect(
      await canvas.findByText(/would not match|nesutaptų/i, { selector: "p" }),
    ).toBeInTheDocument();
  },
});

export const TesterFollowsThePattern = meta.story({
  args: { initial: categorizationRules[0] },
  play: async ({ canvas }) => {
    const tryIt = canvas.getByRole("button", { name: /^(try it|išbandyti)$/i });
    await fireEvent.change(
      await canvas.findByLabelText(/sample description|pavyzdinis paaiškinimas/i),
      { target: { value: "Pirkinys MAXIMA X-123" } },
    );
    await userEvent.click(tryIt);
    await expect(
      await canvas.findByText(/would set|nustatytų/i, { selector: "p" }),
    ).toBeInTheDocument();

    const pattern = canvas.getByLabelText(/^(text|tekstas)$/i);
    await fireEvent.change(pattern, { target: { value: "LIDL" } });
    await userEvent.click(tryIt);
    await expect(
      await canvas.findByText(/would not match|nesutaptų/i, { selector: "p" }),
    ).toBeInTheDocument();

    await fireEvent.change(pattern, { target: { value: "" } });
    await waitFor(() => expect(tryIt).toBeDisabled());
  },
});

export const SampleFailsOnTheAmount = meta.story({
  args: { initial: categorizationRules[1] },
  parameters: withHandlers(getTestCategorizationRuleMockHandler(ruleTestAmountOnly)),
  play: async ({ canvas }) => {
    await fireEvent.change(
      await canvas.findByLabelText(/sample description|pavyzdinis paaiškinimas/i),
      { target: { value: "TRAFI bilietas" } },
    );
    await fireEvent.change(await canvas.findByLabelText(/sample amount|pavyzdinė suma/i), {
      target: { value: "90.00" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(try it|išbandyti)$/i }));
    await expect(
      await canvas.findByText(/outside the range|nepatenka į rėžį/i, {
        selector: "p",
      }),
    ).toBeInTheDocument();
  },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateCategorizationRuleMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText(/^(name|pavadinimas)$/i), {
      target: { value: "Parduotuvės" },
    });
    await fireEvent.change(await canvas.findByLabelText(/^(text|tekstas)$/i), {
      target: { value: "MAXIMA" },
    });
    await userEvent.click(canvas.getByRole("checkbox", { name: tags[0]!.name }));
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
  },
});

export const SubmitFails = meta.story({
  parameters: withHandlers(getCreateCategorizationRuleMockHandler(failWithStatus(500))),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText(/^(name|pavadinimas)$/i), {
      target: { value: "Parduotuvės" },
    });
    await fireEvent.change(await canvas.findByLabelText(/^(text|tekstas)$/i), {
      target: { value: "MAXIMA" },
    });
    await userEvent.click(canvas.getByRole("checkbox", { name: tags[0]!.name }));
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});
