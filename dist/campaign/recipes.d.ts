import { z } from 'zod';
export declare const recipeSchema: z.ZodObject<{
    url: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    viewport: z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strict", z.ZodTypeAny, {
        width: number;
        height: number;
    }, {
        width: number;
        height: number;
    }>;
    landmarks: z.ZodArray<z.ZodString, "many">;
    steps: z.ZodDefault<z.ZodArray<z.ZodObject<{
        selector: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        selector: string;
    }, {
        selector: string;
    }>, "many">>;
    masks: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    sourcePaths: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strict", z.ZodTypeAny, {
    url: string;
    viewport: {
        width: number;
        height: number;
    };
    masks: string[];
    landmarks: string[];
    steps: {
        selector: string;
    }[];
    sourcePaths: string[];
}, {
    url: string;
    viewport: {
        width: number;
        height: number;
    };
    landmarks: string[];
    masks?: string[] | undefined;
    steps?: {
        selector: string;
    }[] | undefined;
    sourcePaths?: string[] | undefined;
}>;
export type Recipe = z.output<typeof recipeSchema>;
export declare function replay(recipe: Recipe): Promise<{
    png: Buffer;
    text: string;
    masks: Array<{
        x: number;
        y: number;
        width: number;
        height: number;
    }>;
}>;
//# sourceMappingURL=recipes.d.ts.map