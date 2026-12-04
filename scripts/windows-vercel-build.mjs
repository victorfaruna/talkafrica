// Windows can create directory junctions without Developer Mode privileges.
// Limit this build-only compatibility shim to the Vercel function directory.
import fs from 'node:fs';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';
if (process.platform === 'win32') {
    const symlink = fs.symlinkSync;
    const functions = path.resolve('.vercel/output/functions') + path.sep;
    fs.symlinkSync = function (target, destination, type) {
        const resolved = path.resolve(String(destination));
        const source = path.resolve(path.dirname(resolved), String(target));
        if (!type && resolved.startsWith(functions) && fs.statSync(source).isDirectory()) {
            return symlink(source, resolved, 'junction');
        }
        return symlink(target, destination, type);
    };
    syncBuiltinESMExports();
}
