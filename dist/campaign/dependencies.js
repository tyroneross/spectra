import { lstat, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
// The local scene server exposes siblings of the HTML entry. Include scripts,
// fonts and images in revision checks. Require a dedicated, bounded folder.
export async function sceneFiles(entry) {
    const paths = [];
    let count = 0, bytes = 0;
    async function walk(dir, depth) {
        if (depth > 10)
            throw Error('Use a dedicated HTML scene folder.');
        for (const name of await readdir(dir)) {
            const path = join(dir, name);
            const info = await lstat(path);
            if (++count > 512 || (bytes += info.size) > 256 * 1024 * 1024)
                throw Error('Use a smaller HTML scene folder.');
            if (info.isDirectory())
                await walk(path, depth + 1);
            else if (info.isFile())
                paths.push(path);
            else
                throw Error('HTML scenes require regular files without symbolic links.');
        }
    }
    await walk(dirname(entry), 0);
    return paths.sort();
}
//# sourceMappingURL=dependencies.js.map