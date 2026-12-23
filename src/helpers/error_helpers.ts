import type { Closure, ClosureArgs, Constructor } from '@noeldemartin/utils/types';

import type JSError from './JSError';
import { isPromiseLike } from './object_helpers';
import { evaluate } from './value_helpers';
import type { EvaluatesTo } from './value_helpers';

export type SilencedResult<Result, Default> = [Result] extends [never]
    ? Default
    : Result extends PromiseLike<infer Value>
      ? Promise<Value | Default>
      : Result | Default;

export interface SilencedOptions<Default = null> {
    default?: Default;
    ignore?: Constructor<Error> | Constructor<Error>[];
}

/* oxlint-disable typescript/no-explicit-any */
export function assert(assertion: EvaluatesTo<boolean>, message?: string): void;
export function assert<E extends Error = Error>(
    assertion: EvaluatesTo<boolean>,
    errorClass?: Constructor<E>,
    ...params: ConstructorParameters<Constructor<E>>
): void;
export function assert(
    assertion: EvaluatesTo<boolean>,
    messageOrClass?: string | Constructor<Error>,
    ...params: any[]
): void {
    evaluate(assertion) || fail(messageOrClass as any, ...params);
}
/* oxlint-enable typescript/no-explicit-any */

export function catchError(callback: () => unknown): Error | null {
    try {
        callback();

        return null;
    } catch (error) {
        return error as Error;
    }
}

/* oxlint-disable typescript/no-explicit-any */
export function fail<T = any>(message?: string): T;
export function fail<T = any, E extends Constructor<Error> = Constructor<Error>>(
    errorClass?: E,
    ...params: ConstructorParameters<E>
): T;
export function fail<T = any, E extends Constructor<JSError> = Constructor<JSError>>(
    errorClass?: E,
    ...params: ConstructorParameters<E>
): T;
export function fail(messageOrClass: string | Constructor<Error> = 'Something went wrong', ...params: any[]): any {
    const errorClass = typeof messageOrClass === 'string' ? Error : messageOrClass;

    throw new errorClass(...(typeof messageOrClass === 'string' ? [messageOrClass] : params));
}
/* oxlint-enable typescript/no-explicit-any */

export function silenced<Result, Default>(
    promise: Promise<Result>,
    options: SilencedOptions<Default> & { default: Default },
): Promise<Result | Default>;
export function silenced<Result>(promise: Promise<Result>, options?: SilencedOptions): Promise<Result | null>;
export function silenced<Args extends ClosureArgs, Result, Default>(
    operation: Closure<Args, Result>,
    options: SilencedOptions<Default> & { default: Default },
): Closure<Args, SilencedResult<Result, Default>>;
export function silenced<Args extends ClosureArgs, Result>(
    operation: Closure<Args, Result>,
    options?: SilencedOptions,
): Closure<Args, SilencedResult<Result, null>>;
export function silenced<Args extends ClosureArgs, Result, Default>(
    operationOrPromise: Closure<Args, Result> | Promise<Result>,
    options: SilencedOptions<Default | null> = {},
):
    | Closure<Args, Result | Promise<Awaited<Result> | Default | null> | Default | null>
    | Promise<Result | Default | null> {
    const errorClasses = options.ignore && (Array.isArray(options.ignore) ? options.ignore : [options.ignore]);
    const silence = (error: unknown): Default | null => {
        if (errorClasses && !errorClasses.some((errorClass) => error instanceof errorClass)) {
            throw error;
        }

        return 'default' in options ? (options.default as Default) : null;
    };

    if (typeof operationOrPromise !== 'function') {
        return operationOrPromise.catch(silence);
    }

    return (...args: Args) => {
        try {
            const result = operationOrPromise(...args);

            return isPromiseLike(result) ? Promise.resolve(result).catch(silence) : result;
        } catch (error) {
            return silence(error);
        }
    };
}
