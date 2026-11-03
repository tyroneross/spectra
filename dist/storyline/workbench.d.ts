import { type ServerResponse } from 'node:http';
import { z } from 'zod';
export declare const narrativeSchema: z.ZodEffects<z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    campaign: z.ZodString;
    title: z.ZodEffects<z.ZodString, string, string>;
    savedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    beats: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">>, "many">;
    outputFormat: z.ZodOptional<z.ZodEnum<["video", "text", "essay", "page"]>>;
    draft: z.ZodOptional<z.ZodString>;
    pages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>, "many">>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    schemaVersion: z.ZodLiteral<1>;
    campaign: z.ZodString;
    title: z.ZodEffects<z.ZodString, string, string>;
    savedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    beats: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">>, "many">;
    outputFormat: z.ZodOptional<z.ZodEnum<["video", "text", "essay", "page"]>>;
    draft: z.ZodOptional<z.ZodString>;
    pages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>, "many">>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    schemaVersion: z.ZodLiteral<1>;
    campaign: z.ZodString;
    title: z.ZodEffects<z.ZodString, string, string>;
    savedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    beats: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">>, "many">;
    outputFormat: z.ZodOptional<z.ZodEnum<["video", "text", "essay", "page"]>>;
    draft: z.ZodOptional<z.ZodString>;
    pages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>, "many">>;
}, z.ZodTypeAny, "passthrough">>, z.objectOutputType<{
    schemaVersion: z.ZodLiteral<1>;
    campaign: z.ZodString;
    title: z.ZodEffects<z.ZodString, string, string>;
    savedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    beats: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">>, "many">;
    outputFormat: z.ZodOptional<z.ZodEnum<["video", "text", "essay", "page"]>>;
    draft: z.ZodOptional<z.ZodString>;
    pages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>, "many">>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    schemaVersion: z.ZodLiteral<1>;
    campaign: z.ZodString;
    title: z.ZodEffects<z.ZodString, string, string>;
    savedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    beats: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        role: z.ZodString;
        time: z.ZodString;
        message: z.ZodEffects<z.ZodString, string, string>;
        description: z.ZodString;
        purpose: z.ZodString;
    }, z.ZodTypeAny, "passthrough">>, "many">;
    outputFormat: z.ZodOptional<z.ZodEnum<["video", "text", "essay", "page"]>>;
    draft: z.ZodOptional<z.ZodString>;
    pages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        id: z.ZodString;
        title: z.ZodString;
        sections: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            id: z.ZodString;
            level: z.ZodNumber;
            heading: z.ZodString;
            body: z.ZodString;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>, "many">>;
}, z.ZodTypeAny, "passthrough">>;
export type Narrative = z.infer<typeof narrativeSchema>;
export declare function narrativeText(narrative: Narrative): string;
export declare function narrativeMarkdown(narrative: Narrative): string;
/** A campaign-scoped browser editor. Never starts the capture daemon or renders video. */
export declare function startStorylineWorkbench(directory: string, port?: number): Promise<{
    server: import("node:http").Server<typeof import("node:http").IncomingMessage, typeof ServerResponse>;
    url: string;
    directory: string;
}>;
//# sourceMappingURL=workbench.d.ts.map