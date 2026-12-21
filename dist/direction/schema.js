import { z } from 'zod';
/**
 * Wire shape of a direction request. Any field may be omitted: missing ones
 * are detected from `text`, and the result names anything that was assumed.
 */
export const directionInputSchema = z.object({
    text: z.string().optional().describe('The brief in plain language; audience, goal and channel are detected from it'),
    audience: z.enum(['developer', 'enterprise', 'investor', 'smb', 'consumer']).optional(),
    goal: z.enum(['awareness', 'evaluation', 'conversion', 'onboarding', 'retention']).optional(),
    channel: z.enum(['short-vertical', 'paid-social', 'linkedin', 'product-hunt', 'app-store', 'website-hero', 'youtube-demo', 'youtube-tutorial', 'docs', 'sales-deck']).optional(),
    platform: z.enum(['web', 'macos', 'ios', 'watchos', 'terminal']).optional(),
    durationSec: z.number().optional(),
}).describe('Audience / goal / channel for the video; sets pacing, zoom, style, canvas and caption defaults');
//# sourceMappingURL=schema.js.map