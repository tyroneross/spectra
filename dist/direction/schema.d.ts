import { z } from 'zod';
/**
 * Wire shape of a direction request. Any field may be omitted: missing ones
 * are detected from `text`, and the result names anything that was assumed.
 */
export declare const directionInputSchema: z.ZodObject<{
    text: z.ZodOptional<z.ZodString>;
    audience: z.ZodOptional<z.ZodEnum<["developer", "enterprise", "investor", "smb", "consumer"]>>;
    goal: z.ZodOptional<z.ZodEnum<["awareness", "evaluation", "conversion", "onboarding", "retention"]>>;
    channel: z.ZodOptional<z.ZodEnum<["short-vertical", "paid-social", "linkedin", "product-hunt", "app-store", "website-hero", "youtube-demo", "youtube-tutorial", "docs", "sales-deck"]>>;
    platform: z.ZodOptional<z.ZodEnum<["web", "macos", "ios", "watchos", "terminal"]>>;
    durationSec: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    text?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | undefined;
    audience?: "developer" | "enterprise" | "investor" | "smb" | "consumer" | undefined;
    goal?: "awareness" | "evaluation" | "conversion" | "onboarding" | "retention" | undefined;
    channel?: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck" | undefined;
    durationSec?: number | undefined;
}, {
    text?: string | undefined;
    platform?: "web" | "macos" | "ios" | "watchos" | "terminal" | undefined;
    audience?: "developer" | "enterprise" | "investor" | "smb" | "consumer" | undefined;
    goal?: "awareness" | "evaluation" | "conversion" | "onboarding" | "retention" | undefined;
    channel?: "docs" | "app-store" | "short-vertical" | "paid-social" | "linkedin" | "product-hunt" | "website-hero" | "youtube-demo" | "youtube-tutorial" | "sales-deck" | undefined;
    durationSec?: number | undefined;
}>;
//# sourceMappingURL=schema.d.ts.map