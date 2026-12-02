import preview from "#.storybook/preview";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { AccountResponse, StatementFormat } from "@/api/generated/model";
import { Section } from "@/components/ui/section/section";
import { accounts, checkingAccount } from "@/storybook/fixtures";
import { ImportUploadForm } from "./import-upload-form";

interface HarnessProps {
  accounts?: AccountResponse[];
  previewPending?: boolean;
  fileError?: string;
  secondary?: boolean;
  disabled?: boolean;
  format?: StatementFormat;
}

function UploadFormHarness({
  accounts: accountList = accounts,
  previewPending = false,
  fileError,
  secondary = false,
  disabled = false,
  format = "swedbankCsv",
}: Readonly<HarnessProps>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [accountId, setAccountId] = useState(accountList[0]?.id ?? "");

  return (
    <Section className="w-[min(48rem,90vw)]">
      <ImportUploadForm
        accounts={accountList}
        accountId={accountId}
        onAccountChange={setAccountId}
        format={format}
        fileInputRef={fileInputRef}
        onPreview={() =>
          toast.message(fileInputRef.current?.files?.[0]?.name ?? "No file selected")
        }
        onFileChange={() => toast.message("File changed")}
        previewPending={previewPending}
        fileError={fileError}
        secondary={secondary}
        disabled={disabled}
      />
    </Section>
  );
}

const meta = preview.meta({
  title: "Features/Imports/ImportUploadForm",
  component: UploadFormHarness,
});

export const Default = meta.story();

export const XmlStatement = meta.story({ args: { format: "camt053" } });

export const PreviewPending = meta.story({ args: { previewPending: true } });

export const FileError = meta.story({
  args: { fileError: "Choose a CSV file first." },
});

export const AfterPreview = meta.story({ args: { secondary: true } });

export const ConfirmInProgress = meta.story({
  args: { secondary: true, disabled: true },
});

export const SingleAccount = meta.story({
  args: { accounts: [checkingAccount] },
});

export const LongAccountNames = meta.story({
  args: {
    accounts: accounts.map((account) => ({
      ...account,
      name: `${account.name} with a considerably longer descriptive label than usual`,
    })),
  },
});
