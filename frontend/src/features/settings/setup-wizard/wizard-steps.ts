export const wizardSteps = ["basics", "features", "start", "notifications", "tour"] as const;

export type WizardStep = (typeof wizardSteps)[number];
