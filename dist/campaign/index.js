import { readFile } from 'node:fs/promises';
import { automation } from './automation.js';
import { doctor } from './readiness.js';
import { review } from './review.js';
import { sync, handoff } from './placements.js';
import { produce } from './produce.js';
const usage = `spectra campaign <action> [JSON | @file]
  doctor                         Check recording prerequisites
  recipe, recapture, freshness    Save a local web setup, refresh a shot or check changes
  suggest, bind, compile         Choose library footage and build a story draft
  assemble, render, variants     Join takes, render a story or generate channel versions
  review, scan, redact, decide   Inspect cuts, check privacy, mask a copy or sign off
  sync, handoff                  Preview local replacements or prepare editor files
Use an absolute output directory for review. See docs/campaign-production.md for inputs.`;
export async function campaign(action, params) {
    switch (action) {
        case 'doctor':
            return doctor(params);
        case 'recipe':
        case 'recapture':
        case 'freshness':
        case 'suggest':
        case 'bind':
        case 'compile':
            return automation(action, params);
        case 'assemble':
        case 'render':
        case 'variants':
            return produce(action, params);
        case 'review':
        case 'scan':
        case 'redact':
        case 'decide':
            return review(action, params);
        case 'sync':
            return sync(params);
        case 'handoff':
            return handoff(params);
        default:
            throw new Error('Unknown campaign action. Run spectra campaign --help.');
    }
}
export async function campaignCli(args) {
    const [action, raw = '{}'] = args;
    if (!action || ['help', '--help', '-h'].includes(action)) {
        console.log(usage);
        return;
    }
    try {
        if (args.length > 2)
            throw new Error('Supply one JSON object or @file.');
        const result = await campaign(action, JSON.parse(raw.startsWith('@') ? await readFile(raw.slice(1), 'utf8') : raw));
        console.log(JSON.stringify(result, null, 2));
        if (result &&
            typeof result === 'object' &&
            (('ready' in result && !result.ready) ||
                ('valid' in result && !result.valid) ||
                ('verdict' in result && result.verdict !== 'clean')))
            process.exitCode = 2;
    }
    catch (error) {
        console.error(JSON.stringify({ error: error.message }));
        process.exitCode = 1;
    }
}
//# sourceMappingURL=index.js.map