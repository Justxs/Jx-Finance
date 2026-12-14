import { useTranslation } from "react-i18next";
import type { NotificationResponse, NotificationType } from "@/api/generated/model";
import { useDate, useMoney, useMonthName, useNumberFormat } from "@/hooks/use-formatters";
import { parseIso } from "@/lib/calendar";
import { maskDigits } from "@/lib/mask-amount";
import { useAmountsHidden } from "@/stores/privacy-store";

type Describe = (notification: NotificationResponse) => string;

export function useNotificationText(): Describe {
  const { t } = useTranslation();
  const date = useDate();
  const money = useMoney();
  const factorFormat = useNumberFormat({ maximumFractionDigits: 1 });
  const monthName = useMonthName();
  const amountsHidden = useAmountsHidden();

  function serverMessage(notification: NotificationResponse) {
    return amountsHidden ? maskDigits(notification.message) : notification.message;
  }

  function onDate(notification: NotificationResponse, describe: (day: Date) => string) {
    const day = notification.payload.dueDate ? parseIso(notification.payload.dueDate) : null;
    return day ? describe(day) : serverMessage(notification);
  }

  function budget(notification: NotificationResponse) {
    const { thresholdPercent, period } = notification.payload;
    if (!period) {
      return serverMessage(notification);
    }

    const periodName = t(`budgets.periods.${period}`);
    return notification.type === "budgetExceeded"
      ? t("notifications.budgetExceeded", { period: periodName })
      : t("notifications.budgetWarning", { period: periodName, percent: thresholdPercent ?? 80 });
  }

  const texts = {
    billDue: (notification) =>
      onDate(notification, (due) =>
        t(`notifications.billDue.${notification.payload.shape ?? "expense"}`, {
          date: date.format(due),
        }),
      ),
    budgetWarning: budget,
    budgetExceeded: budget,
    unusualAmount: (notification) => {
      const { amount, typicalAmount, factor, currency } = notification.payload;
      return amount && typicalAmount && factor
        ? t("notifications.unusualAmount", {
            amount: money.format(Number(amount), currency ?? undefined),
            typical: money.format(Number(typicalAmount), currency ?? undefined),
            factor: factorFormat.format(factor),
          })
        : serverMessage(notification);
    },
    unusualAmounts: (notification) => {
      const { count } = notification.payload;
      return count ? t("notifications.unusualAmounts", { count }) : serverMessage(notification);
    },
    recurringPriceRise: (notification) => {
      const { amount, typicalAmount, currency } = notification.payload;
      return amount && typicalAmount
        ? t("notifications.recurringPriceRise", {
            amount: money.format(Number(amount), currency ?? undefined),
            expected: money.format(Number(typicalAmount), currency ?? undefined),
          })
        : serverMessage(notification);
    },
    monthReadyToClose: (notification) => {
      const { month } = notification.payload;
      return month
        ? t("notifications.monthReadyToClose", { month: monthName(month) })
        : serverMessage(notification);
    },
    warrantyExpiring: (notification) =>
      onDate(notification, (until) =>
        t("notifications.warrantyExpiring", { date: date.format(until) }),
      ),
    importWaiting: () => t("notifications.importWaiting"),
    lowBalance: (notification) => {
      const { amount, currency } = notification.payload;
      if (!amount) {
        return serverMessage(notification);
      }
      return onDate(notification, (belowZeroOn) =>
        t("notifications.lowBalance", {
          date: date.format(belowZeroOn),
          amount: money.format(Number(amount), currency ?? undefined),
        }),
      );
    },
    monthlyDigest: (notification) => {
      const { digest } = notification.payload;
      return digest
        ? t("notifications.monthlyDigest", {
            income: money.format(Number(digest.income), digest.currency),
            expense: money.format(Number(digest.expense), digest.currency),
            net: money.formatSigned(Number(digest.net), "auto", digest.currency),
          })
        : serverMessage(notification);
    },
  } satisfies Record<NotificationType, Describe>;

  return (notification) => texts[notification.type](notification);
}
