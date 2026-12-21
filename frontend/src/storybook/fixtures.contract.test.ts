import { describe, expect, test } from "vite-plus/test";
import type { ZodType } from "zod";
import * as schemas from "@/api/schemas/index.zod";
import * as fixtures from "./fixtures";
import { paginate } from "./handlers/lists";

interface Contract {
  schema: ZodType;
  toResponse?: (fixture: unknown) => unknown;
}

const exported: Record<string, unknown> = fixtures;

function asPage(fixture: unknown) {
  return paginate(Array.isArray(fixture) ? fixture : [], new URLSearchParams("pageSize=100000"));
}

function asList(fixture: unknown) {
  return [fixture];
}

function asItems(fixture: unknown) {
  return { items: fixture };
}

function asHousehold(fixture: unknown) {
  return { ...fixtures.familyHousehold, members: fixture };
}

function asInvitedHousehold(fixture: unknown) {
  return { ...fixtures.familyHousehold, invitations: fixture };
}

function asSplitTransaction(fixture: unknown) {
  return { ...fixtures.splitTransaction, lines: fixture };
}

function asLedgerGroup(fixture: unknown) {
  return asPage([{ kind: "group", transaction: null, group: fixture }]);
}

function asCategoryBreakdown(fixture: unknown) {
  return { ...fixtures.emptyCategoryBreakdown, items: fixture };
}

function asImportPreview(fixture: unknown) {
  return { ...fixtures.importPreview, rows: fixture };
}

function asImportStatement(fixture: unknown) {
  return { ...fixtures.importPreview, statement: fixture };
}

function asUnusualTransaction(fixture: unknown) {
  return { ...fixtures.longDescriptionTransaction, unusual: fixture };
}

function asForecast(fixture: unknown) {
  return { ...fixtures.emptyCashFlowForecast, accounts: [fixture] };
}

function asCalendar(fixture: unknown) {
  return { ...fixtures.emptyBillsCalendar, occurrences: [fixture] };
}

function asPortfolio(fixture: unknown) {
  return { ...fixtures.emptyPortfolio, holdings: [fixture] };
}

function asReceiptReading(fixture: unknown) {
  return { ...fixtures.receiptReading, result: fixture };
}

const contracts: Record<string, Contract> = {
  currentUser: { schema: schemas.MeResponse },
  currentUserWithTwoFactor: { schema: schemas.MeResponse },
  unverifiedUser: { schema: schemas.MeResponse },
  emailSubscriber: { schema: schemas.MeResponse },
  digestSubscriber: { schema: schemas.MeResponse },
  householdDigestSubscriber: { schema: schemas.MeResponse },
  smtpSettings: { schema: schemas.SmtpSettingsResponse },
  smtpSettingsOff: { schema: schemas.SmtpSettingsResponse },
  smtpTestSent: { schema: schemas.SendTestEmailResponse },
  receiptReading: { schema: schemas.ReadReceiptResponse },
  receiptReadingWithCandidate: { schema: schemas.ReadReceiptResponse },
  receiptReadingMisread: { schema: schemas.ReadReceiptResponse },
  receiptReadingOneCategory: { schema: schemas.ReadReceiptResponse },
  receiptReadingRemembered: { schema: schemas.ReadReceiptResponse },
  receiptReadingReturn: { schema: schemas.ReadReceiptResponse },
  receiptReadingReturnUnlinked: { schema: schemas.ReadReceiptResponse },
  receiptReadingPdf: { schema: schemas.ReadReceiptResponse },
  receiptReadingInvoice: { schema: schemas.ReadReceiptResponse },
  receiptReadingUnreadLines: { schema: schemas.ReadReceiptResponse },
  receiptReadingWithPhotoLocation: { schema: schemas.ReadReceiptResponse },
  rememberedItemCategories: { schema: schemas.ReceiptItemCategoriesResponse },
  noRememberedItemCategories: { schema: schemas.ReceiptItemCategoriesResponse },
  placeSuggestions: { schema: schemas.PlacesResponse },
  nearbyPlaceSuggestions: { schema: schemas.PlacesResponse },
  ownPlaces: { schema: schemas.PlacesResponse },
  categorySuggestionByRule: { schema: schemas.SuggestCategoryResponse },
  categorySuggestionLearned: { schema: schemas.SuggestCategoryResponse },
  noCategorySuggestion: { schema: schemas.SuggestCategoryResponse },
  uncategorizedSuggestions: { schema: schemas.UncategorizedSuggestionsResponse },
  maximaReceipt: { schema: schemas.ReadReceiptResponse, toResponse: asReceiptReading },
  discordSettings: { schema: schemas.DiscordSettingsResponse },
  discordSettingsEmpty: { schema: schemas.DiscordSettingsResponse },
  discordSettingsGone: { schema: schemas.DiscordSettingsResponse },
  discordSettingsUnreadable: { schema: schemas.DiscordSettingsResponse },
  discordSettingsFailing: { schema: schemas.DiscordSettingsResponse },
  telegramSettings: { schema: schemas.TelegramSettingsResponse },
  telegramSettingsEmpty: { schema: schemas.TelegramSettingsResponse },
  telegramSettingsRemoved: { schema: schemas.TelegramSettingsResponse },
  telegramSettingsUnreadable: { schema: schemas.TelegramSettingsResponse },
  telegramSettingsFailing: { schema: schemas.TelegramSettingsResponse },
  memberUser: { schema: schemas.UsersResponseItem },
  longNameUser: { schema: schemas.UsersResponseItem },
  inactiveUser: { schema: schemas.UsersResponseItem },
  users: { schema: schemas.UsersResponse },
  memberImportResult: { schema: schemas.ImportMyDataResponse },
  householdMembers: { schema: schemas.HouseholdResponse, toResponse: asHousehold },
  familyHousehold: { schema: schemas.HouseholdResponse },
  gardenHousehold: { schema: schemas.HouseholdResponse },
  households: { schema: schemas.HouseholdsResponse },
  pendingInvitations: { schema: schemas.HouseholdResponse, toResponse: asInvitedHousehold },
  receivedInvitations: { schema: schemas.HouseholdInvitationsResponse },
  checkingAccount: { schema: schemas.AccountResponse },
  savingsAccount: { schema: schemas.AccountResponse },
  sharedAccount: { schema: schemas.AccountResponse },
  brokerAccount: { schema: schemas.AccountResponse },
  accounts: { schema: schemas.AccountsResponse },
  archivedAccount: { schema: schemas.ArchivedAccountsResponseItem },
  archivedSharedAccount: { schema: schemas.ArchivedAccountsResponseItem },
  archivedAccounts: { schema: schemas.ArchivedAccountsResponse },
  atRiskAccountForecast: { schema: schemas.CashFlowForecastResponse, toResponse: asForecast },
  savingsAccountForecast: { schema: schemas.CashFlowForecastResponse, toResponse: asForecast },
  usualSpendingAccountForecast: {
    schema: schemas.CashFlowForecastResponse,
    toResponse: asForecast,
  },
  calmAccountForecast: { schema: schemas.CashFlowForecastResponse, toResponse: asForecast },
  cashFlowForecast: { schema: schemas.CashFlowForecastResponse },
  usualSpendingCashFlowForecast: { schema: schemas.CashFlowForecastResponse },
  calmCashFlowForecast: { schema: schemas.CashFlowForecastResponse },
  otherCurrenciesCashFlowForecast: { schema: schemas.CashFlowForecastResponse },
  emptyCashFlowForecast: { schema: schemas.CashFlowForecastResponse },
  categories: { schema: schemas.CategoriesResponse },
  tags: { schema: schemas.TagsResponse },
  payeeNames: { schema: schemas.PayeeNamesResponse },
  categorizationRules: { schema: schemas.CategorizationRulesResponse },
  rulesRunPreview: { schema: schemas.PreviewCategorizationRunResponse },
  suggestedRules: { schema: schemas.SuggestedRulesResponse },
  rulesRunNothing: { schema: schemas.PreviewCategorizationRunResponse },
  ruleTestNoMatch: { schema: schemas.TestCategorizationRuleResponse },
  ruleTestAmountOnly: { schema: schemas.TestCategorizationRuleResponse },
  incomeCategories: { schema: schemas.CategoriesResponse },
  expenseCategories: { schema: schemas.CategoriesResponse },
  splitTransactionLines: { schema: schemas.TransactionResponse, toResponse: asSplitTransaction },
  payeeUnusual: { schema: schemas.TransactionResponse, toResponse: asUnusualTransaction },
  categoryUnusual: { schema: schemas.TransactionResponse, toResponse: asUnusualTransaction },
  linkedRefund: { schema: schemas.TransactionResponse },
  unlinkedRefund: { schema: schemas.TransactionResponse },
  refundTransactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  hugeAmountTransactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  foreignCurrencyTransactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  possibleDuplicatePair: { schema: schemas.TransactionsResponse, toResponse: asPage },
  transactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  monthTransactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  emptyTransactionsSummary: { schema: schemas.TransactionsSummaryResponse },
  tripGroupMembers: { schema: schemas.TransactionsResponse, toResponse: asPage },
  tripGroupMembersResponse: { schema: schemas.TransactionGroupMembersResponse },
  tripGroup: { schema: schemas.LedgerResponse, toResponse: asLedgerGroup },
  sharedTripGroup: { schema: schemas.LedgerResponse, toResponse: asLedgerGroup },
  partlyMatchingTripGroup: { schema: schemas.LedgerResponse, toResponse: asLedgerGroup },
  transactionGroups: { schema: schemas.TransactionGroupsResponse },
  ledgerItems: { schema: schemas.LedgerResponse, toResponse: asPage },
  transfers: { schema: schemas.TransfersResponse, toResponse: asPage },
  manualTransfer: { schema: schemas.UpdateTransferResponse },
  crossCurrencyTransfer: { schema: schemas.UpdateTransferResponse },
  importedFromTransfer: { schema: schemas.UpdateTransferResponse },
  importedToCrossCurrencyTransfer: { schema: schemas.UpdateTransferResponse },
  importedBothTransfer: { schema: schemas.UpdateTransferResponse },
  conversions: { schema: schemas.ConversionsResponse, toResponse: asPage },
  conversionWithFee: { schema: schemas.UpdateConversionResponse },
  conversionWithoutFee: { schema: schemas.UpdateConversionResponse },
  importedConversion: { schema: schemas.UpdateConversionResponse },
  settings: { schema: schemas.SettingsResponse },
  publicSettings: { schema: schemas.PublicSettingsResponse },
  currencies: { schema: schemas.CurrenciesResponse },
  budgets: { schema: schemas.BudgetsResponse },
  budgetSuggestions: { schema: schemas.BudgetSuggestionsResponse },
  weeklyBudgetSuggestions: { schema: schemas.BudgetSuggestionsResponse },
  youngBudgetSuggestions: { schema: schemas.BudgetSuggestionsResponse },
  goalWithTargetDate: { schema: schemas.GoalsResponseItem },
  goals: { schema: schemas.GoalsResponse },
  recurringBills: { schema: schemas.RecurringBillsResponse },
  recurringTotals: { schema: schemas.RecurringTotalsResponse },
  settledRecurringTotals: { schema: schemas.RecurringTotalsResponse },
  emptyRecurringTotals: { schema: schemas.RecurringTotalsResponse },
  subscriptionCandidates: { schema: schemas.SubscriptionCandidatesResponse },
  receiptItems: { schema: schemas.ReceiptItemsResponse },
  noReceiptItems: { schema: schemas.ReceiptItemsResponse },
  monthCloseYear: { schema: schemas.MonthCloseYearResponse },
  reconciliations: { schema: schemas.ReconciliationsResponse },
  matchedReconciliation: { schema: schemas.RecordReconciliationResponse },
  differingReconciliation: { schema: schemas.RecordReconciliationResponse },
  reconciliationPreview: { schema: schemas.ReconciliationPreviewResponse },
  firstReconciliationPreview: { schema: schemas.ReconciliationPreviewResponse },
  usdReconciliationPreview: { schema: schemas.ReconciliationPreviewResponse },
  longReconciliationPreview: { schema: schemas.ReconciliationPreviewResponse },
  monthUncategorizedTransactions: { schema: schemas.TransactionsResponse, toResponse: asPage },
  monthBillsDue: { schema: schemas.RecurringBillsResponse },
  notifications: { schema: schemas.NotificationsResponse },
  assets: { schema: schemas.AssetsResponse },
  apartmentValuations: { schema: schemas.AssetValuationsResponse },
  carValuations: { schema: schemas.AssetValuationsResponse },
  apartmentValueHistory: { schema: schemas.AssetValueHistoryResponse },
  carValueHistory: { schema: schemas.AssetValueHistoryResponse },
  debts: { schema: schemas.DebtsResponse },
  zeroRateDebt: { schema: schemas.DebtsResponse, toResponse: asList },
  linearDebt: { schema: schemas.DebtsResponse, toResponse: asList },
  mortgageSchedule: { schema: schemas.DebtScheduleResponse },
  mortgageScheduleWithExtra: { schema: schemas.DebtScheduleResponse },
  mortgageScheduleWithLumpSum: { schema: schemas.DebtScheduleResponse },
  zeroRateSchedule: { schema: schemas.DebtScheduleResponse },
  linearSchedule: { schema: schemas.DebtScheduleResponse },
  trackedMortgage: { schema: schemas.DebtsResponse, toResponse: asList },
  sharedTrackedMortgage: { schema: schemas.DebtsResponse, toResponse: asList },
  mortgagePayments: { schema: schemas.DebtPaymentsResponse },
  mortgageBalances: { schema: schemas.DebtBalancesResponse },
  netWorth: { schema: schemas.NetWorthResponse },
  emptyNetWorth: { schema: schemas.NetWorthResponse },
  netWorthWithOpenBalances: { schema: schemas.NetWorthResponse },
  netWorthHistoryItems: { schema: schemas.NetWorthHistoryResponse, toResponse: asItems },
  netWorthHistory: { schema: schemas.NetWorthHistoryResponse },
  dashboardSummary: { schema: schemas.DashboardSummaryResponse },
  emptyDashboardSummary: { schema: schemas.DashboardSummaryResponse },
  gettingStarted: { schema: schemas.GettingStartedResponse },
  gettingStartedFresh: { schema: schemas.GettingStartedResponse },
  gettingStartedDone: { schema: schemas.GettingStartedResponse },
  monthlyTrendItems: { schema: schemas.MonthlyTrendResponse, toResponse: asItems },
  monthlyTrend: { schema: schemas.MonthlyTrendResponse },
  categoryBreakdownItems: {
    schema: schemas.CategoryBreakdownResponse,
    toResponse: asCategoryBreakdown,
  },
  categoryBreakdown: { schema: schemas.CategoryBreakdownResponse },
  emptyCategoryBreakdown: { schema: schemas.CategoryBreakdownResponse },
  reportSummaryMonth: { schema: schemas.ReportSummaryResponse },
  reportSummaryYear: { schema: schemas.ReportSummaryResponse },
  reportSummaryMonthCompared: { schema: schemas.ReportSummaryResponse },
  emptyReportSummary: { schema: schemas.ReportSummaryResponse },
  importPreviewRows: { schema: schemas.ImportPreviewResponse, toResponse: asImportPreview },
  importPreview: { schema: schemas.ImportPreviewResponse },
  importPreviewAllDuplicates: { schema: schemas.ImportPreviewResponse },
  camtPreviewRows: { schema: schemas.ImportPreviewResponse, toResponse: asImportPreview },
  camtStatement: { schema: schemas.ImportPreviewResponse, toResponse: asImportStatement },
  camtPreview: { schema: schemas.ImportPreviewResponse },
  camtPreviewOtherAccount: { schema: schemas.ImportPreviewResponse },
  mappedCsvPreview: { schema: schemas.ImportPreviewResponse },
  revolutMapping: { schema: schemas.CreateCsvMappingResponse },
  csvMappings: { schema: schemas.ListCsvMappingsResponse },
  inboxFiles: { schema: schemas.ListImportInboxResponse },
  importInboxStatus: { schema: schemas.ImportInboxStatusResponse },
  importInboxQuiet: { schema: schemas.ImportInboxStatusResponse },
  importInboxOff: { schema: schemas.ImportInboxStatusResponse },
  revolutInspection: { schema: schemas.InspectCsvResponse },
  revolutInspectionFitting: { schema: schemas.InspectCsvResponse },
  cardInspection: { schema: schemas.InspectCsvResponse },
  headerlessInspection: { schema: schemas.InspectCsvResponse },
  backups: { schema: schemas.BackupsResponse },
  backupRestored: { schema: schemas.RestoreBackupResponse },
  twoFactorSetup: { schema: schemas.SetupTwoFactorResponse },
  twoFactorRecoveryCodes: { schema: schemas.EnableTwoFactorResponse },
  loginSuccess: { schema: schemas.LoginResponse },
  loginTwoFactorRequired: { schema: schemas.LoginResponse },
  sessions: { schema: schemas.SessionsResponse },
  passkeys: { schema: schemas.PasskeysResponse },
  passkeyOptions: { schema: schemas.BeginPasskeyRegistrationResponse },
  personalApiTokens: { schema: schemas.PersonalApiTokensResponse },
  createdPersonalApiToken: { schema: schemas.CreatePersonalApiTokenResponse },
  setupStatus: { schema: schemas.SetupStatusResponse },
  worldEtf: { schema: schemas.SecuritiesResponseItem },
  usStock: { schema: schemas.SecuritiesResponseItem },
  unpricedStock: { schema: schemas.SecuritiesResponseItem },
  euroCoin: { schema: schemas.SecuritiesResponseItem },
  priceSymbolCandidates: { schema: schemas.FindPriceSymbolResponse },
  priceImportResult: { schema: schemas.ImportSecurityPricesResponse },
  exchangeRateEntries: { schema: schemas.ExchangeRateEntriesResponse },
  marketPriceSettings: { schema: schemas.MarketPriceSettingsResponse },
  marketPriceSettingsOff: { schema: schemas.MarketPriceSettingsResponse },
  marketPriceSettingsWithFailures: { schema: schemas.MarketPriceSettingsResponse },
  marketPriceSync: { schema: schemas.SyncMarketPricesResponse },
  securities: { schema: schemas.SecuritiesResponse },
  securityPrices: { schema: schemas.SecurityPricesResponse },
  valueHistory: { schema: schemas.ValueHistoryResponse },
  partialValueHistory: { schema: schemas.ValueHistoryResponse },
  emptyValueHistory: { schema: schemas.ValueHistoryResponse },
  closedHolding: { schema: schemas.PortfolioResponse, toResponse: asPortfolio },
  losingHolding: { schema: schemas.PortfolioResponse, toResponse: asPortfolio },
  portfolio: { schema: schemas.PortfolioResponse },
  incompletePortfolio: { schema: schemas.PortfolioResponse },
  emptyPortfolio: { schema: schemas.PortfolioResponse },
  allocationTargets: { schema: schemas.AllocationTargetsResponse },
  securityAllocationTargets: { schema: schemas.AllocationTargetsResponse },
  noAllocationTargets: { schema: schemas.AllocationTargetsResponse },
  investmentTransactions: {
    schema: schemas.InvestmentTransactionsResponse,
    toResponse: asPage,
  },
  splitEntry: { schema: schemas.CreateInvestmentTransactionResponse },
  corporateActionEntries: {
    schema: schemas.InvestmentTransactionsResponse,
    toResponse: asPage,
  },
  taxSummary: { schema: schemas.TaxSummaryResponse },
  emptyTaxSummary: { schema: schemas.TaxSummaryResponse },
  incompleteTaxSummary: { schema: schemas.TaxSummaryResponse },
  failedBrokerConnection: { schema: schemas.BrokerConnectionsResponseItem },
  brokerConnections: { schema: schemas.BrokerConnectionsResponse },
  brokerImportResult: { schema: schemas.ImportBrokerReportResponse },
  brokerImportNothingNew: { schema: schemas.ImportBrokerReportResponse },
  brokerImportWithWarnings: { schema: schemas.ImportBrokerReportResponse },
  trashEntries: { schema: schemas.TrashResponse, toResponse: asPage },
  maximaAttachments: { schema: schemas.AttachmentsResponse },
  splitAttachments: { schema: schemas.AttachmentsResponse },
  fullAttachments: { schema: schemas.AttachmentsResponse },
  recordedTrashEntries: { schema: schemas.TrashResponse, toResponse: asPage },
  householdAuditEvents: { schema: schemas.HouseholdAuditResponse, toResponse: asPage },
  settleUp: { schema: schemas.SettleUpResponse },
  evenSettleUp: { schema: schemas.SettleUpResponse },
  sharedExpenses: { schema: schemas.SharedExpensesResponse, toResponse: asPage },
  householdSettlements: { schema: schemas.SettlementsResponse, toResponse: asPage },
  partnerSharedAccount: { schema: schemas.AccountResponse },
  contacts: { schema: schemas.ContactsResponse },
  contactEntries: { schema: schemas.ContactEntriesResponse, toResponse: asPage },
  dinnerSplit: { schema: schemas.CreateContactSplitResponse },
};

const contractsBySuffix: [string, Contract][] = [
  ["Problem", { schema: schemas.ProblemDetailsResponse }],
  ["Notification", { schema: schemas.NotificationsResponseItem }],
  ["Bill", { schema: schemas.RecurringBillResponse }],
  ["Occurrence", { schema: schemas.BillsCalendarResponse, toResponse: asCalendar }],
  ["Calendar", { schema: schemas.BillsCalendarResponse }],
  ["Review", { schema: schemas.MonthReviewResponse }],
  ["Goal", { schema: schemas.GoalsResponseItem }],
  ["Budget", { schema: schemas.BudgetsResponseItem }],
  ["Candidate", { schema: schemas.SubscriptionCandidatesResponseItem }],
  ["Layout", { schema: schemas.DashboardLayoutResponse }],
  ["Transaction", { schema: schemas.TransactionResponse }],
  ["Purchase", { schema: schemas.TransactionResponse }],
  ["Asset", { schema: schemas.AssetsResponse, toResponse: asList }],
];

function buildSummary() {
  return fixtures.buildTransactionsSummary(fixtures.transactions);
}

function buildBreakdown() {
  return asCategoryBreakdown(fixtures.buildCategoryBreakdownItems(fixtures.transactions));
}

function buildTags() {
  return {
    ...fixtures.emptyReportSummary,
    expenseByTag: fixtures.buildTagBreakdownItems(fixtures.transactions),
  };
}

function buildPayees() {
  return {
    ...fixtures.emptyReportSummary,
    expenseByPayee: fixtures.buildPayeeBreakdownItems(fixtures.transactions),
  };
}

function buildPlaces() {
  return {
    ...fixtures.emptyReportSummary,
    expenseByPlace: fixtures.buildPlaceBreakdownItems(fixtures.transactions),
  };
}

function buildReport() {
  return fixtures.buildReportSummary("2026-08-01", "2026-09-30");
}

function buildSchedule() {
  return fixtures.buildDebtSchedule(fixtures.linearDebt, {
    extraMonthly: "25.00",
    lumpSum: "1000.00",
    lumpSumDate: "2027-01-01",
  });
}

const builtResponses: Record<string, { schema: ZodType; build: () => unknown }> = {
  buildDebtSchedule: {
    schema: schemas.DebtScheduleResponse,
    build: buildSchedule,
  },
  buildTransactionsSummary: {
    schema: schemas.TransactionsSummaryResponse,
    build: buildSummary,
  },
  buildCategoryBreakdownItems: {
    schema: schemas.CategoryBreakdownResponse,
    build: buildBreakdown,
  },
  buildReportSummary: {
    schema: schemas.ReportSummaryResponse,
    build: buildReport,
  },
  buildTagBreakdownItems: {
    schema: schemas.ReportSummaryResponse,
    build: buildTags,
  },
  buildPayeeBreakdownItems: {
    schema: schemas.ReportSummaryResponse,
    build: buildPayees,
  },
  buildPlaceBreakdownItems: {
    schema: schemas.ReportSummaryResponse,
    build: buildPlaces,
  },
};

const notApiResponses = [
  "FIXTURE_TODAY",
  "FIXTURE_MONTH",
  "FIXTURE_MONTH_START",
  "FIXTURE_MONTH_END",
  "FIXTURE_YEAR_START",
  "MONTH_CLOSE_MONTH",
  "MONTH_CLOSE_CHANGED_MONTH",
  "MONTH_CLOSE_RUNNING_MONTH",
  "ids",
  "budgetWindows",
  "ratesPerEuro",
  "transactionsCsv",
  "camtStatementXml",
  "revolutCsv",
  "tinyPng",
  "backupRestorePassword",
  "adminPassword",
  "resetLink",
  "monthIncomeCents",
  "monthExpenseCents",
  "INVESTMENT_INCOME_CENTS",
  "INVESTMENT_TAXES_AND_FEES_CENTS",
];

function describeIssues(name: string, schema: ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  if (result.success) {
    return [];
  }
  return result.error.issues.map(
    (issue) => `${name} at ${issue.path.join(".") || "(root)"}: ${issue.message}`,
  );
}

function fixtureNames(): string[] {
  return Object.keys(exported).filter((name) => typeof exported[name] !== "function");
}

function contractOf(name: string): Contract | undefined {
  return contracts[name] ?? contractsBySuffix.find(([suffix]) => name.endsWith(suffix))?.[1];
}

const checked = fixtureNames().filter((name) => contractOf(name) !== undefined);

describe("storybook fixtures match the generated response schemas", () => {
  test.each(checked)("%s", (name) => {
    const contract = contractOf(name)!;
    const fixture = exported[name];
    const response = contract.toResponse ? contract.toResponse(fixture) : fixture;
    expect(describeIssues(name, contract.schema, response)).toEqual([]);
  });

  test.each(Object.keys(builtResponses))("%s result", (name) => {
    const built = builtResponses[name]!;
    expect(describeIssues(name, built.schema, built.build())).toEqual([]);
  });

  test("every exported fixture is checked or explicitly listed as not checkable", () => {
    const unchecked = fixtureNames().filter(
      (name) => contractOf(name) === undefined && !notApiResponses.includes(name),
    );
    expect(unchecked).toEqual([]);
  });

  test("the named contracts and unchecked names only hold existing exports", () => {
    const named = [...Object.keys(contracts), ...notApiResponses];
    expect(named.filter((name) => !(name in exported))).toEqual([]);
  });
});
