import { describe, expect, it } from 'vite-plus/test';

import { compareVersions } from './version_helpers';
import type { CompareVersionsOptions } from './version_helpers';

describe('Version helpers', () => {
    it('compares major, minor, and patch versions', () => {
        expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
        expect(compareVersions('1.0.0', '2.0.0')).toBe(-1);
        expect(compareVersions('2.0.0', '1.0.0')).toBe(1);
        expect(compareVersions('0.2.0', '0.10.0')).toBe(-1);
        expect(compareVersions('0.10.0', '0.2.0')).toBe(1);
        expect(compareVersions('1.2.3', '1.2.4')).toBe(-1);
        expect(compareVersions('1.2.4', '1.2.3')).toBe(1);
    });

    it('compares pre-release versions following npm (SemVer) precedence by default', () => {
        expectAscendingOrder([
            '0.2.0-beta.2',
            '0.2.0-beta.10',
            '0.2.0',
            '1.0.0-alpha',
            '1.0.0-alpha.1',
            '1.0.0-alpha.beta',
            '1.0.0-beta',
            '1.0.0-beta.2',
            '1.0.0-beta.11',
            '1.0.0-dev.1',
            '1.0.0-rc.1',
            '1.0.0-snapshot.1',
            '1.0.0',
        ]);
    });

    it('compares pre-release versions following conventional release stage order', () => {
        expectAscendingOrder(
            [
                '1.0.0-custom.1',
                '1.0.0-dev.1',
                '1.0.0-nightly.1',
                '1.0.0-snapshot.1',
                '1.0.0-canary.1',
                '1.0.0-experimental.1',
                '1.0.0-next.1',
                '1.0.0-a.2',
                '1.0.0-alpha',
                '1.0.0-alpha.1',
                '1.0.0-alpha2',
                '1.0.0-alpha10',
                '1.0.0-b.2',
                '1.0.0-beta',
                '1.0.0-beta.1',
                '1.0.0-beta-2',
                '1.0.0-beta-10',
                '1.0.0-pre.2',
                '1.0.0-preview.1',
                '1.0.0-rc.1',
                '1.0.0-rc2',
                '1.0.0',
            ],
            { prereleaseOrder: 'conventional' },
        );
    });

    it('normalizes case, aliases, and separators in conventional pre-release order', () => {
        const options: CompareVersionsOptions = { prereleaseOrder: 'conventional' };

        expect(compareVersions('1.0.0-SNAPSHOT', '1.0.0-alpha.1', options)).toBe(-1);
        expect(compareVersions('1.0.0-Beta.1', '1.0.0-beta.1', options)).toBe(0);
        expect(compareVersions('1.0.0-Beta.1', '1.0.0-RC.1', options)).toBe(-1);
        expect(compareVersions('1.0.0-a1', '1.0.0-b1', options)).toBe(-1);
        expect(compareVersions('1.0.0-b1', '1.0.0-rc1', options)).toBe(-1);
        expect(compareVersions('1.0.0-alpha.2', '1.0.0-alpha1', options)).toBe(1);
        expect(compareVersions('1.0.0-alpha.2', '1.0.0-alpha2', options)).toBe(0);
        expect(compareVersions('1.0.0-a.2', '1.0.0-alpha.1', options)).toBe(-1);
        expect(compareVersions('1.0.0-b.2', '1.0.0-beta.1', options)).toBe(-1);
    });

    it('supports custom pre-release ordering', () => {
        expectAscendingOrder(
            ['1.0.0-feature.1', '1.0.0-internal.1', '1.0.0-eap.1', '1.0.0-eap.2', '1.0.0-rc.1', '1.0.0'],
            { prereleaseOrder: ['internal', 'eap', 'rc'] },
        );
    });

    it('handles hyphens inside pre-release identifiers', () => {
        expect(compareVersions('1.0.0-alpha-1', '1.0.0-alpha-2')).toBe(-1);
        expect(compareVersions('1.0.0-alpha-2', '1.0.0-alpha-1')).toBe(1);
        expect(compareVersions('1.0.0-alpha-1', '1.0.0-alpha-1')).toBe(0);
    });

    it('ignores build metadata and optional v prefix', () => {
        expect(compareVersions('v1.2.3', '1.2.3')).toBe(0);
        expect(compareVersions('V1.2.3', '1.2.3')).toBe(0);
        expect(compareVersions('1.0.0+build.1', '1.0.0+build.2')).toBe(0);
        expect(compareVersions('1.0.0-beta.1+exp.sha.5114f85', '1.0.0-beta.1+20130313144700')).toBe(0);
    });

    it('normalizes missing trailing version segments', () => {
        expect(compareVersions('1', '1.0.0')).toBe(0);
        expect(compareVersions('1.2', '1.2.0')).toBe(0);
        expect(compareVersions('1.2', '1.2.1')).toBe(-1);
    });

    it('throws on invalid versions', () => {
        for (const version of ['', 'foo', '1.x', '1..0', '1.0.0-', '1.0.0-alpha..1', '1.0.0+', '1.0.0-al$pha']) {
            expect(() => compareVersions(version, '1.0.0')).toThrow(`Invalid version: '${version}'`);
            expect(() => compareVersions('1.0.0', version)).toThrow(`Invalid version: '${version}'`);
        }
    });

    function expectAscendingOrder(versions: string[], options?: CompareVersionsOptions): void {
        versions.forEach((current, index) => {
            expect(compareVersions(current, current, options)).toBe(0);

            for (const next of versions.slice(index + 1)) {
                expect(compareVersions(current, next, options)).toBe(-1);
                expect(compareVersions(next, current, options)).toBe(1);
            }
        });
    }
});
