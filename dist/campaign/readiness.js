import { z } from 'zod';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { DaemonClient } from '../client/daemon-client.js';
import { probe, runProcess } from '../pipeline/story-process.js';
import { requireFfmpeg } from '../media/ffmpeg.js';
const request = z
    .object({
    target: z.string().trim().min(1).default('macos'),
    actions: z.boolean().default(false),
    testRecording: z.boolean().default(false),
    cwd: z.string().min(1).optional(),
})
    .strict();
export function assessCapture(health, target, actions = false, development = false) {
    const desktop = !/^(https?:\/\/|sim:)/i.test(target);
    const launcher = health.servedBy?.launcherPath;
    const issues = [];
    if (health.apiVersion !== 2)
        issues.push('Update the app and recording service to compatible API versions.');
    if (desktop) {
        if (!health.windowServer.connected || !health.aquaSession)
            issues.push('Use a logged-in Mac desktop session.');
        if (!development && !launcher?.endsWith('/Spectra.app/Contents/Helpers/spectra-daemon-launcher')) {
            issues.push('Verify the recording service is running from the installed Spectra.app bundle and recheck.');
        }
        for (const name of actions ? ['screen-recording', 'accessibility'] : ['screen-recording']) {
            const permission = health.permissions?.find((p) => p.permission === name);
            if (permission?.state !== 'granted') {
                issues.push(permission?.message ||
                    `${name} is ${permission?.state ?? 'unknown'}. Check Privacy & Security for the recording service and retry.`);
            }
        }
    }
    return {
        target,
        ready: !issues.length,
        issues,
        permissions: health.permissions,
        servedBy: health.servedBy,
        daemonVersion: health.daemonVersion,
        apiVersion: health.apiVersion,
        scope: desktop ? 'macos' : 'service-only',
    };
}
export async function doctor(input) {
    const { target, actions, testRecording, cwd } = request.parse(input);
    const client = new DaemonClient({ surface: 'cli', callerName: 'spectra-doctor' });
    const health = await client.call('health', { includePermissions: true });
    const result = assessCapture(health, target, actions, process.env.SPECTRA_HELPER_MODE === 'development');
    if (!testRecording || !result.ready)
        return result;
    if (target === 'macos' || !cwd)
        throw new Error('Choose a target and project cwd for the two-second recording.');
    const session = await client.call('createSession', {
        target,
        repoPath: resolve(cwd),
        record: true,
    });
    const sessionId = session.sessionId;
    try {
        await client.call('startRecording', { sessionId, captureAudio: false, captureMicrophone: false });
        await delay(2000);
        const saved = await client.call('stopRecording', { sessionId });
        if (!('path' in saved) || !saved.path)
            throw new Error('No test recording was saved.');
        const media = await probe(saved.path);
        if (!media.width || media.videoDuration < 0.5)
            throw new Error('The test clip has no usable video.');
        await runProcess(requireFfmpeg(), [
            '-v',
            'error',
            '-xerror',
            '-i',
            saved.path,
            '-frames:v',
            '1',
            '-f',
            'null',
            '-',
        ]);
        return {
            ...result,
            test: { path: saved.path, ...media, launched: session.launched, confirmTargetVisually: true },
        };
    }
    finally {
        await client.call('closeSession', { sessionId });
    }
}
//# sourceMappingURL=readiness.js.map