import { PasswordFieldPreview as PasswordField } from "@base-ui/react/password-field";
import { Eye, EyeOff } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input/input";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<"input">, "type">;

function PasswordInput({ id, disabled, className, ...props }: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <PasswordField.Root id={id} disabled={disabled}>
      <PasswordField.Group className="relative">
        <PasswordField.Input
          {...props}
          id={id}
          render={<Input className={cn("pr-10 pointer-coarse:pr-12", className)} />}
        />
        <PasswordField.Toggle
          aria-label={t("actions.showPassword")}
          className="absolute inset-y-0 right-0.5 my-auto"
          render={<Button type="button" variant="ghost" size="icon-sm" />}
        >
          <PasswordField.ToggleIndicator match="off">
            <EyeOff />
          </PasswordField.ToggleIndicator>
          <PasswordField.ToggleIndicator match="on">
            <Eye />
          </PasswordField.ToggleIndicator>
        </PasswordField.Toggle>
      </PasswordField.Group>
    </PasswordField.Root>
  );
}

export { PasswordInput };
