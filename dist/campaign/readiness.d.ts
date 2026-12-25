import type { HealthResult } from '../contract/core-api.js';
export declare function assessCapture(health: HealthResult, target: string, actions?: boolean, development?: boolean): {
    target: string;
    ready: boolean;
    issues: string[];
    permissions: import("../contract/core-api.js").PermissionStatus[] | undefined;
    servedBy: {
        distRoot: string;
        launcherPath?: string;
    } | undefined;
    daemonVersion: string;
    apiVersion: 2;
    scope: string;
};
export declare function doctor(input: unknown): Promise<{
    target: string;
    ready: boolean;
    issues: string[];
    permissions: import("../contract/core-api.js").PermissionStatus[] | undefined;
    servedBy: {
        distRoot: string;
        launcherPath?: string;
    } | undefined;
    daemonVersion: string;
    apiVersion: 2;
    scope: string;
} | {
    test: {
        launched: import("../contract/core-api.js").LaunchInfo | undefined;
        confirmTargetVisually: boolean;
        duration: number;
        videoDuration: number;
        width: number;
        height: number;
        audio: boolean;
        path: string;
    };
    target: string;
    ready: boolean;
    issues: string[];
    permissions: import("../contract/core-api.js").PermissionStatus[] | undefined;
    servedBy: {
        distRoot: string;
        launcherPath?: string;
    } | undefined;
    daemonVersion: string;
    apiVersion: 2;
    scope: string;
}>;
//# sourceMappingURL=readiness.d.ts.map