import { test } from '@playwright/test';

/**
 * Method decorator that wraps a page-object method in `test.step()`, so every
 * business action appears as a named, timed step in the HTML / Allure report
 * and in the trace viewer.
 *
 *   @step('Search for a product')
 *   async search(term: string) { ... }
 *
 * Without a title the step is named `ClassName.methodName`.
 * Uses standard (TC39) decorators, so `experimentalDecorators` must stay off.
 */
export function step(title?: string) {
  return function <This extends object, Args extends unknown[], Return>(
    target: (this: This, ...args: Args) => Promise<Return>,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<Return>>,
  ) {
    return function (this: This, ...args: Args): Promise<Return> {
      const name = title ?? `${this.constructor.name}.${String(context.name)}`;
      return test.step(name, () => target.call(this, ...args), { box: true });
    };
  };
}
