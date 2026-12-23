import JSError from '@noeldemartin/utils/helpers/JSError';
import { describe, expect, it } from 'vite-plus/test';

import { catchError, fail, silenced } from './error_helpers';

describe('Error helpers', () => {
    it('throws an error', () => {
        const error = catchError(() => fail());

        expect(error).not.toBeNull();
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe('Something went wrong');
    });

    it('throws an error message', () => {
        const error = catchError(() => fail('foobar'));

        expect(error).not.toBeNull();
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe('foobar');
    });

    it('throws an error class', () => {
        const error = catchError(() => fail(StubError));

        expect(error).not.toBeNull();
        expect(error).toBeInstanceOf(StubError);
        expect((error as Error).message).toBe('Custom message: 500');
    });

    it('throws an error class with parameters', () => {
        const error = catchError(() => fail(StubError, 404));

        expect(error).not.toBeNull();
        expect(error).toBeInstanceOf(StubError);
        expect((error as StubError).message).toBe('Custom message: 404');
    });

    it('silences promises', async () => {
        // Arrange
        const promise = Promise.reject(new Error('foobar'));

        // Act
        const result = await silenced(promise);

        // Assert
        expect(result).toBeNull();
    });

    it('silences operations with default values', async () => {
        // Arrange
        const operation = silenced(
            async (value: number): Promise<number> => {
                throw new StubError(value);
            },
            { default: 42 },
        );

        // Act
        const result = await operation(1);

        // Assert
        expect(result).toEqual(42);
    });

    it('silences synchronous operations without wrapping their results in a promise', () => {
        const operation = silenced(
            (value: number) => {
                if (value < 0) {
                    throw new StubError();
                }

                return value * 2;
            },
            { default: null, ignore: StubError },
        );

        expect(operation(2)).toBe(4);
        expect(operation(-1)).toBeNull();
    });

    it('propagates synchronous errors outside the ignore list', () => {
        const operation = silenced(
            () => {
                throw new Error('foobar');
            },
            { ignore: StubError },
        );

        expect(operation).toThrow('foobar');
    });

    it('silences only the given errors', async () => {
        // Arrange
        const operation = silenced(async (error: Error) => Promise.reject(error), { ignore: [StubError] });

        // Act & Assert
        await expect(operation(new StubError())).resolves.toBeNull();
        await expect(operation(new Error('foobar'))).rejects.toThrow('foobar');
        await expect(silenced(Promise.reject(new StubError()), { ignore: StubError })).resolves.toBeNull();
    });
});

class StubError extends JSError {
    constructor(errorCode: number = 500) {
        super(`Custom message: ${errorCode}`);
    }
}
