import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vite-plus/test';

import IndexedDBMap from './IndexedDBMap';

describe('IndexedDBMap', () => {
    let map: IndexedDBMap<{ name: string }>;
    let namespaceIndex = 0;

    beforeEach(() => {
        map?.close();
        map = new IndexedDBMap(`indexeddb-map-test-${namespaceIndex++}`);
    });

    it('lists keys and entries', async () => {
        // Arrange
        await map.set('b', { name: 'Bob' });
        await map.set('a', { name: 'Alice' });

        // Act
        const keys = await map.keys();
        const entries = await map.entries();

        // Assert
        expect(keys).toEqual(['a', 'b']);
        expect(entries).toEqual([
            ['a', { name: 'Alice' }],
            ['b', { name: 'Bob' }],
        ]);
    });

    it('lists nothing when empty', async () => {
        expect(await map.entries()).toEqual([]);
        expect(await map.keys()).toEqual([]);
    });

    it('reflects deletions', async () => {
        // Arrange
        await map.set('a', { name: 'Alice' });
        await map.set('b', { name: 'Bob' });

        // Act
        await map.delete('a');

        // Assert
        expect(await map.entries()).toEqual([['b', { name: 'Bob' }]]);
    });
});
