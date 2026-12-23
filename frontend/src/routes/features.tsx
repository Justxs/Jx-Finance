import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { FeaturesPage, featureGroupKeys } from "@/features/landing/features-page/features-page";
import { optionalParam } from "@/lib/search-schema";

export const featuresSearchSchema = z.object({
  group: optionalParam(z.enum(featureGroupKeys)),
});

export const Route = createFileRoute("/features")({
  validateSearch: featuresSearchSchema,
  component: FeaturesPage,
});
