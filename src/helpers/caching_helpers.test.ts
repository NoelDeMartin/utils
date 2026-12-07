import { describe, expect, it } from 'vite-plus/test';

import { asyncMemo, memo, once, setAsyncMemo } from './caching_helpers';

describe('Cache helpers', () => {
    it('caches results', () => {
        // Arrange
        let calls = 0;
        const key = 'store';
        const result = 42;
        const results = [];
        const operation = () => (calls++, result);

        // Act
        results.push(memo(key, operation));
        results.push(memo(key, operation));
        results.push(memo(key, operation));

        // Assert
        expect(calls).toBe(1);

        results.forEach((actualResult) => expect(actualResult).toEqual(result));
    });

    it('caches async results', async () => {
        // Arrange
        let calls = 0;
        const key = 'store';
        const result = 42;
        const operation = () => (calls++, Promise.resolve(result));

        // Act
        const results = await Promise.all([
            asyncMemo(key, operation),
            asyncMemo(key, operation),
            asyncMemo(key, operation),
        ]);

        // Assert
        expect(calls).toBe(1);

        results.forEach((actualResult) => expect(actualResult).toEqual(result));
    });

    it('does not cache async failures', async () => {
        // Arrange
        let calls = 0;
        const key = 'failing-store';
        const result = 42;
        const operation = () => {
            calls++;

            return calls === 1 ? Promise.reject(new Error('Failed')) : Promise.resolve(result);
        };

        // Act
        const failure = await asyncMemo(key, operation).catch((error) => error);
        const actualResult = await asyncMemo(key, operation);

        // Assert
        expect(failure).toBeInstanceOf(Error);
        expect(actualResult).toBe(result);
        expect(calls).toBe(2);
    });

    it('sets cached async results', async () => {
        // Arrange
        let calls = 0;
        const key = 'store';
        const lazyResult = 42;
        const eagerResult = 23;
        const operation = () => (calls++, Promise.resolve(lazyResult));

        // Act
        setAsyncMemo(key, eagerResult);

        const results = await Promise.all([
            asyncMemo(key, operation),
            asyncMemo(key, operation),
            asyncMemo(key, operation),
        ]);

        // Assert
        expect(calls).toBe(0);

        results.forEach((actualResult) => expect(actualResult).toEqual(eagerResult));
    });

    it('caches results using once', () => {
        // Arrange.
        let count = 0;
        const counter = () => count++;
        const cachedCounter = once(counter);

        // Act.
        cachedCounter();
        cachedCounter();
        cachedCounter();

        // Assert.
        expect(count).toEqual(1);
    });
});
