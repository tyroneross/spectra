import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { storySchema, storyTimeline } from '../pipeline/story-schema.js';
import { composeStory } from '../pipeline/story.js';
import { directionInputSchema } from '../direction/schema.js';
import { resolveDirection } from '../direction/resolve.js';
import { lintScript } from '../direction/lint.js';
const duration = z.number().int().min(100).max(600000);
const unit = z.number().min(0).max(1);
const focus = z
    .object({
    startMs: z.number().int().nonnegative(),
    endMs: z.number().int().positive(),
    cx: unit,
    cy: unit,
    scale: z.number().min(1).max(3).optional(),
    confidence: unit.optional(),
    label: z.string().optional(),
})
    .strict();
const segment = z
    .object({
    id: z.string().min(1),
    input: z.string().min(1),
    durationMs: duration,
    message: z.string().min(1),
    caption: z.string().optional(),
    startMs: z.number().nonnegative().default(0),
    keepAudio: z.boolean().default(false),
    still: z.boolean().default(false),
    focus: z.array(focus).max(100).default([]),
    evidence: z.string().min(1).optional(),
    producer: z.string().min(1).default('Imported media'),
})
    .strict();
const assembly = z
    .object({
    title: z.string().min(1),
    segments: z.array(segment).min(1).max(128),
    outro: segment.optional(),
    direction: directionInputSchema.optional(),
    reducedMotion: z.boolean().default(false),
    music: z.string().optional(),
    narration: z
        .array(z.object({
        sceneId: z.string(),
        file: z.string(),
        text: z.string(),
        offsetMs: z.number().int().nonnegative().optional(),
    }))
        .optional(),
    cache: z.boolean().optional(),
    duckMusic: z.boolean().optional(),
    fps: z.number().optional(),
    canvas: z.object({ width: z.number(), height: z.number() }).optional(),
    outDir: z.string().min(1).optional(),
    preview: z.boolean().default(false),
})
    .strict();
export function assemble(input) {
    const p = assembly.parse(input);
    const profile = p.direction && resolveDirection(p.direction).profile;
    const notes = [];
    const scenes = [...p.segments, ...(p.outro ? [p.outro] : [])].map((s) => {
        const input = resolve(s.input);
        const common = { id: s.id, keyMessage: s.message, durationMs: s.durationMs, caption: s.caption };
        if (s.still) {
            if (s.startMs || s.keepAudio || s.focus.length || s.evidence)
                throw new Error('Stills accept duration, producer and caption only.');
            return { ...common, source: { kind: 'still', input, producer: s.producer } };
        }
        const clip = { input, startMs: s.startMs, keepAudio: s.keepAudio };
        if (!s.evidence) {
            if (s.focus.length)
                throw new Error('Provide capture evidence before applying camera focus.');
            return { ...common, source: { kind: 'media', ...clip, producer: s.producer } };
        }
        const beats = s.focus.map((f, i) => {
            if (f.startMs >= f.endMs || f.endMs > s.durationMs || (i && f.startMs < s.focus[i - 1].endMs))
                throw new Error('Invalid focus timing in ' + s.id);
            const wide = p.reducedMotion || (f.confidence ?? 1) < 0.8;
            if (wide)
                notes.push(s.id + ' beat ' + (i + 1) + ' stays wide due to reduced motion or low confidence.');
            return {
                id: s.id + '-' + i,
                startMs: f.startMs,
                endMs: f.endMs,
                stepText: profile?.text.allowed === false ? undefined : f.label,
                zoom: wide ? undefined : { cx: f.cx, cy: f.cy, scale: f.scale ?? profile?.render.zoom.scale ?? 1.45 },
            };
        });
        return {
            ...common,
            source: {
                kind: 'capture',
                ...clip,
                evidence: s.evidence,
                polish: beats.some((b) => b.zoom || b.stepText)
                    ? { script: { beats }, style: profile?.render.style }
                    : undefined,
            },
        };
    });
    const story = storySchema.parse({
        schemaVersion: 1,
        id: 'assembly',
        title: p.title,
        scenes,
        fps: p.fps ?? profile?.render.fps,
        canvas: p.canvas ?? profile?.render.canvas ?? { width: 1280, height: 720 },
        music: p.music,
        narration: p.narration,
        cache: p.cache,
        duckMusic: p.duckMusic,
        audioTargets: profile && {
            musicDbfs: profile.audio.musicDbfs.min,
            voiceoverDbfs: profile.audio.voiceoverDbfs.min,
        },
    });
    return { story, notes, preview: p.preview, outDir: p.outDir };
}
const variants = z
    .object({
    storyPath: z.string().min(1),
    outDir: z.string().min(1),
    preview: z.boolean().default(false),
    targets: z
        .array(directionInputSchema
        .extend({
        channel: directionInputSchema.shape.channel.unwrap(),
        overrides: z
            .record(z
            .object({
            caption: z.string().optional(),
            durationMs: duration.optional(),
            source: z.unknown().optional(),
        })
            .strict())
            .optional(),
    })
        .strict())
        .min(1)
        .max(10),
})
    .strict();
function variant(story, target) {
    const { profile, brief } = resolveDirection(target);
    const { canvas, fps } = profile.render;
    for (const id of Object.keys(target.overrides ?? {})) {
        if (!story.scenes.some((s) => s.id === id))
            throw new Error('Unknown scene override: ' + id);
    }
    const plan = storySchema.parse({
        ...story,
        canvas,
        fps,
        audioTargets: story.audioTargets ?? {
            musicDbfs: profile.audio.musicDbfs.min,
            voiceoverDbfs: profile.audio.voiceoverDbfs.min,
        },
        scenes: story.scenes.map((s) => ({ ...s, ...target.overrides?.[s.id] })),
    });
    for (const scene of plan.scenes) {
        const source = scene.source;
        if (source.kind !== 'capture' || !source.polish)
            continue;
        if (profile.render.spotlight === 'off') {
            delete source.polish.spotlight;
            if (source.polish.style === 'bold')
                source.polish.style = 'cool';
        }
        if (!profile.text.allowed) {
            delete source.polish.script.finalCaption;
            for (const b of source.polish.script.beats) {
                delete b.stepLabel;
                delete b.stepText;
            }
        }
    }
    const beats = storyTimeline(plan).map((s) => ({
        id: s.id,
        startMs: s.startMs,
        endMs: s.endMs,
        stepText: s.caption,
    }));
    return { channel: target.channel, brief, story: plan, findings: lintScript({ beats }, profile, { canvas }) };
}
export async function produce(action, params) {
    if (action === 'assemble') {
        const plan = assemble(params);
        if (plan.preview)
            return plan;
        if (!plan.outDir)
            throw new Error('Set outDir or use preview.');
        return { notes: plan.notes, result: await composeStory(plan.story, resolve(plan.outDir)) };
    }
    const base = variants.pick({ storyPath: true, outDir: true });
    const { storyPath, outDir } = base.strip().parse(params);
    const story = storySchema.parse(JSON.parse(await readFile(storyPath, 'utf8')));
    if (action === 'render') {
        base.strict().parse(params);
        return composeStory(story, resolve(outDir));
    }
    const { targets, preview } = variants.parse(params);
    if (new Set(targets.map((t) => t.channel)).size !== targets.length)
        throw new Error('Repeated channel');
    const plans = targets.map((t) => variant(story, t));
    if (preview)
        return plans;
    const results = [];
    for (const plan of plans) {
        const result = await composeStory(plan.story, join(resolve(outDir), plan.channel));
        results.push({ channel: plan.channel, findings: plan.findings, result });
    }
    return results;
}
//# sourceMappingURL=produce.js.map