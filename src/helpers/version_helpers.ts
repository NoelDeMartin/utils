import { compare } from './logical_helpers';

const VERSION_REGEX = /^v?(\d+(?:\.\d+)*)(?:-([0-9a-z-]+(?:\.[0-9a-z-]+)*))?(?:\+[0-9a-z-]+(?:\.[0-9a-z-]+)*)?$/i;
const NUMERIC_IDENTIFIER = /^\d+$/;
const TAGGED_IDENTIFIER = /^([a-z]+)-?(\d+)$/;
const CONVENTIONAL_PRERELEASE_RANKS = createPrereleaseRanks([
    'dev',
    'nightly',
    'snapshot',
    'canary',
    'experimental',
    'next',
    'a',
    'alpha',
    'b',
    'beta',
    'pre',
    'preview',
    'rc',
]);

type PrereleaseRanks = Map<string, number>;

interface ParsedVersion {
    core: number[];
    prerelease: string[];
}

function createPrereleaseRanks(order: readonly string[]): PrereleaseRanks {
    return new Map(order.map((tag, rank) => [tag.toLowerCase(), rank]));
}

function resolvePrereleaseRanks(order: VersionPrereleaseOrder): PrereleaseRanks | null {
    if (order === 'npm') {
        return null;
    }

    if (order === 'conventional') {
        return CONVENTIONAL_PRERELEASE_RANKS;
    }

    return createPrereleaseRanks(order);
}

function parseVersion(version: string): ParsedVersion {
    const match = version.trim().match(VERSION_REGEX);

    if (!match) {
        throw new Error(`Invalid version: '${version}'`);
    }

    const [, core = '', prerelease] = match;

    return {
        core: core.split('.').map((part) => Number.parseInt(part, 10)),
        prerelease: prerelease?.split('.') ?? [],
    };
}

function normalizePrerelease(prerelease: string[], ranks: PrereleaseRanks | null): string[] {
    if (!ranks) {
        return prerelease;
    }

    return prerelease.flatMap((identifier) => {
        const lowercaseIdentifier = identifier.toLowerCase();

        if (ranks.has(lowercaseIdentifier)) {
            return [lowercaseIdentifier];
        }

        const [, tag, number] = lowercaseIdentifier.match(TAGGED_IDENTIFIER) ?? [];

        if (tag && number && ranks.has(tag)) {
            return [tag, number];
        }

        return [lowercaseIdentifier];
    });
}

function compareCores(a: number[], b: number[]): 1 | -1 | 0 {
    const length = Math.max(a.length, b.length);

    for (let i = 0; i < length; i++) {
        const result = compare(a[i] ?? 0, b[i] ?? 0);

        if (result !== 0) {
            return result;
        }
    }

    return 0;
}

function comparePrereleaseIdentifiers(a: string, b: string, ranks: PrereleaseRanks | null): 1 | -1 | 0 {
    const aIsNumeric = NUMERIC_IDENTIFIER.test(a);
    const bIsNumeric = NUMERIC_IDENTIFIER.test(b);

    if (aIsNumeric && bIsNumeric) {
        return compare(Number.parseInt(a, 10), Number.parseInt(b, 10));
    }

    if (aIsNumeric !== bIsNumeric) {
        return aIsNumeric ? -1 : 1;
    }

    const rankResult = ranks ? compare(ranks.get(a) ?? -1, ranks.get(b) ?? -1) : 0;

    if (rankResult !== 0) {
        return rankResult;
    }

    return compare(a, b);
}

function comparePrereleases(a: string[], b: string[], ranks: PrereleaseRanks | null): 1 | -1 | 0 {
    if (a.length === 0 && b.length === 0) {
        return 0;
    }

    if (a.length === 0) {
        return 1;
    }

    if (b.length === 0) {
        return -1;
    }

    const length = Math.min(a.length, b.length);

    for (let i = 0; i < length; i++) {
        const result = comparePrereleaseIdentifiers(a[i] ?? '', b[i] ?? '', ranks);

        if (result !== 0) {
            return result;
        }
    }

    return compare(a.length, b.length);
}

export type VersionPrereleaseOrder = 'npm' | 'conventional' | readonly string[];

export interface CompareVersionsOptions {
    prereleaseOrder?: VersionPrereleaseOrder;
}

export function compareVersions(a: string, b: string, options: CompareVersionsOptions = {}): 1 | -1 | 0 {
    const aVersion = parseVersion(a);
    const bVersion = parseVersion(b);
    const coresResult = compareCores(aVersion.core, bVersion.core);

    if (coresResult !== 0) {
        return coresResult;
    }

    const ranks = resolvePrereleaseRanks(options.prereleaseOrder ?? 'npm');

    return comparePrereleases(
        normalizePrerelease(aVersion.prerelease, ranks),
        normalizePrerelease(bVersion.prerelease, ranks),
        ranks,
    );
}
