import { describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';
import { renderHook } from '@testing-library/react';
import { z } from 'zod';
import { createCogsState, type StateObject } from '../../src/CogsState';
import {
  createPluginContext,
  type ChainMethodContext,
  type MethodContext,
  type MethodPath,
  type CogsPluginBuilder,
} from '../../src/plugins';

describe('plugin return types', () => {
  it('infers StateObject for plugin initialState keys', () => {
    const { createPlugin } = createPluginContext();
    const taskManagerPlugin = createPlugin('taskManager').initialState(() => ({
      tasks: [] as Array<{ id: number; title: string; done: boolean }>,
      filter: 'all' as string,
    }));

    const { useCogsState } = createCogsState({}, { plugins: [taskManagerPlugin] });
    const { result } = renderHook(() => useCogsState('tasks'));

    expectTypeOf(result.current.$get()).toEqualTypeOf<
      Array<{ id: number; title: string; done: boolean }>
    >();
    expectTypeOf(result.current).not.toBeAny();
  });

  it('preserves plugin method argument and return types', () => {
    const { createPlugin } = createPluginContext();
    const uploadPlugin = createPlugin('upload').object({
      sendToS3: (ctx, bucket: string, prefix?: string) => ({
        bucket,
        prefix,
        path: ctx.path,
      }),
    });

    const { useCogsState } = createCogsState(
      {
        assets: {
          image: 'avatar.png',
        },
      },
      { plugins: [uploadPlugin] },
    );

    const { result } = renderHook(() => useCogsState('assets'));

    expectTypeOf(result.current.$sendToS3).parameters.toEqualTypeOf<
      [bucket: string, prefix?: string]
    >();
    expectTypeOf(result.current.$sendToS3('bucket')).toMatchTypeOf<{
      bucket: string;
      prefix: string | undefined;
      path: string[];
    }>();

    // @ts-expect-error bucket must be a string
    result.current.$sendToS3(123);

    // @ts-expect-error plugin chain methods are exposed with a $ prefix
    result.current.sendToS3('bucket');
  });

  it('combines custom methods from multiple plugins', () => {
    const { createPlugin: createShapePlugin } = createPluginContext({
      options: z.object({ logs: z.boolean().optional() }),
      pluginMetaData: z.object({ cacheKey: z.string().optional() }),
    });
    const { createPlugin: createTablePlugin } = createPluginContext({
      fieldMetaData: z.object({ page: z.number() }),
    });

    type ShapeMethods = {
      groups: {
        object: {
          status: (_ctx: ChainMethodContext, scope: string) => { scope: string; valid: boolean };
        };
      };
    };
    type EmittedShapePlugin = CogsPluginBuilder<
      'shape',
      { logs: boolean | undefined },
      { cacheKey: string | undefined },
      unknown,
      never,
      ShapeMethods,
      true,
      true,
      true,
      true,
      false,
      true,
      { editor: { name: string } }
    >;

    const shapePlugin: EmittedShapePlugin = createShapePlugin('shape')
      .initialState(() => ({ editor: { name: 'Draft' } }))
      .transformState(() => {})
      .onFormUpdate(() => {})
      .onUpdate(() => {})
      .object({
        status: (_ctx, scope: string) => ({ scope, valid: true }),
      });

    function table<Row>(_ctx: unknown, rows: Row[]) {
      return { rows };
    }

    const tablePlugin = createTablePlugin('table').array({
      table,
    });
    const plugins = [shapePlugin, tablePlugin];

    const { useCogsState } = createCogsState({ rows: [{ id: 1 }] }, { plugins });
    const { result } = renderHook(() => useCogsState('editor'));
    const { result: rowsResult } = renderHook(() => useCogsState('rows'));

    expectTypeOf(result.current.$status).parameters.toEqualTypeOf<[scope: string]>();
    expectTypeOf(result.current.$status('save')).toEqualTypeOf<{
      scope: string;
      valid: boolean;
    }>();
    expectTypeOf(rowsResult.current.$table([{ id: 2 }])).toEqualTypeOf<{
      rows: unknown[];
    }>();

    // @ts-expect-error shape method retains its own argument type
    result.current.$status(42);
  });

  it('types the array receiver and restricts array plugin methods to compatible arrays', () => {
    type Company = { name: string; employees: number };
    const { createPlugin } = createPluginContext();
    const directory = createPlugin('directory').array({
      count: ({ state: rows }) => rows.$get().length,
      orderBy: ({ state: companies }: MethodContext<Company[]>, key: keyof Company) => {
        const sorted = companies.$sort((a, b) => String(a[key]).localeCompare(String(b[key])));
        sorted.$list((row) => {
          expectTypeOf(row.employees.$get()).toEqualTypeOf<number>();
        });
        return sorted.$filter((row) => row.employees > 0).$get();
      },
    });
    const { useCogsState } = createCogsState(
      { workspace: { companies: [] as Company[], names: ['Ada'], query: '', empty: null } },
      { plugins: [directory] },
    );
    const { result } = renderHook(() => useCogsState('workspace'));

    expectTypeOf(result.current.companies.$orderBy('employees')).toEqualTypeOf<Company[]>();
    expectTypeOf(result.current.names.$count()).toEqualTypeOf<number>();
    // @ts-expect-error the key must be a Company field
    result.current.companies.$orderBy('city');
    // @ts-expect-error the method expects a Company array
    result.current.names.$orderBy('name');
    // @ts-expect-error array methods are not available on scalar fields
    result.current.query.$count();
    // @ts-expect-error a null-only field cannot be used as an array
    result.current.empty.$count();
  });
  it('narrows targets, preserves path overrides, and carries paths through views', () => {
    const { createPlugin } = createPluginContext({ options: z.object({ prefix: z.string() }) });
    const person = { name: 'Ada' };
    const editor = { profile: person, address: person, users: [person], active: true, count: 0 };
    const plugin = createPlugin('actions')
      .initialState(() => ({ editor }))
      .at((s) => s.profile, {
        save: (ctx, id: number) => {
          expectTypeOf(ctx.state.name.$get()).toEqualTypeOf<string>();
          expectTypeOf(ctx.options?.prefix).toEqualTypeOf<string | undefined>();
          return id;
        },
        avatar: () => true,
      })
      .root({ persist: () => true })
      .object({ save: (ctx, text: string) => text })
      .primitive({ display: () => 'text' })
      .boolean({ display: (ctx, label: string) => ctx.$get() && !!label })
      .number({ double: (ctx) => ctx.$get() * 2 })
      .string({ uppercase: (ctx) => ctx.state.$get().toUpperCase() })
      .at((s) => s.users.$, { userId: (ctx) => ctx.state.name.$get() });
    const { useCogsState } = createCogsState({}, { plugins: [plugin] });
    const state = useCogsState('editor');
    state.$persist();
    expectTypeOf(state.profile.$save(1)).toEqualTypeOf<number>();
    expectTypeOf(state.address.$save('x')).toEqualTypeOf<string>();
    expectTypeOf(state.active.$display('yes')).toEqualTypeOf<boolean>();
    expectTypeOf(state.count.$display()).toEqualTypeOf<string>();
    expectTypeOf(state.count.$double()).toEqualTypeOf<number>();
    expectTypeOf(
      state.users
        .$filter(() => true)
        .$sort(() => 0)
        .$index(0)
        .$userId(),
    ).toEqualTypeOf<string>();
    state.users.$list((row) => row.$userId());
    state.profile.name.$uppercase();
    // @ts-expect-error root methods stay on the slice
    state.address.$persist();
    // @ts-expect-error identical object shape but different path
    state.address.$avatar();
    // @ts-expect-error only array items at users.$ have this method
    state.profile.$userId();
    // @ts-expect-error path-specific method replaces the object signature
    state.profile.$save('x');
    // @ts-expect-error boolean override replaces primitive signature
    state.active.$display();
    // @ts-expect-error no object methods on arrays
    state.users.$save('x');
    // @ts-expect-error no string methods on numbers
    state.count.$uppercase();
    // @ts-expect-error unknown target
    createPlugin('bad').typo({});
  });

  it('supports externally typed selectors and dynamic keys', () => {
    type Job = { status: string };
    const queue = { instances: {} as Record<string, Job>, other: { status: '' } };
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('jobs').at((s: MethodPath<typeof queue>) => s.instances.$, {
      machine: (ctx) => ctx.state.status.$get(),
    });
    const { useCogsState } = createCogsState({ queue }, { plugins: [plugin] });
    const state = useCogsState('queue');
    expectTypeOf(state.instances['job']!.$machine()).toEqualTypeOf<string>();
    // @ts-expect-error this object lives outside instances
    state.other.$machine();
  });
  it('rejects wrong contexts, unsafe writes and reserved names', () => {
    const { createPlugin } = createPluginContext();
    const tools = createPlugin('tools').initialState(() => ({ editor: { names: ['Ada'] } }));
    // @ts-expect-error a number is not a method context
    tools.object({ wrong: (ctx: number) => ctx.toFixed() });
    // @ts-expect-error the old array proxy signature cannot receive a context
    tools.array({ legacy: (rows: StateObject<string[]>) => rows.$filter(() => true) });
    // @ts-expect-error the argument must be a context for an array
    tools.array({ wrong: (ctx: MethodContext<number>) => ctx.$get() });
    // @ts-expect-error scoped methods have the same handler checks
    tools.at((s) => s.names, { wrong: (ctx: number) => ctx });
    // @ts-expect-error core proxy names are reserved
    tools.array({ update: () => 'override' });
    // @ts-expect-error core names are also reserved inside .at()
    tools.at((s) => s.names, { filter: () => true });
    // @ts-expect-error unknown slice cannot infer a path from an untyped selector
    createPlugin('missingShape').at((s) => s.items, { read: () => true });
    // @ts-expect-error a string handler cannot target a known array
    tools.at((s) => s.names, 'string', { read: () => true });
    // @ts-expect-error a path selector must select an existing property
    tools.at((s) => s.typo, { read: () => true });
    tools.array({
      change: (ctx) => {
        ctx.$update((prev) => prev.slice(1));
        // @ts-expect-error the replacement must be an array
        ctx.$update(1);
        // @ts-expect-error the updater must return an array
        ctx.$update(() => 1);
        // @ts-expect-error the original proxy is also typed
        ctx.state.$update(1);
      },
      names: (ctx: MethodContext<string[]>) => {
        ctx.$update((prev) => [...prev, 'Grace']);
        // @ts-expect-error numbers are not names
        ctx.$update([1]);
      },
    });
  });

  it('narrows scoped targets across distinct initial slices and keeps fallback signatures', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('mixed')
      .initialState(() => ({
        first: { items: ['x'], other: ['y'], name: 'A' },
        second: { items: 42, flag: true },
      }))
      .array({ read: (ctx) => ctx.$get().length })
      .at((s) => s.name, { clean: (ctx) => ctx.$get().trim() })
      .at((s) => s.flag, { invert: (ctx) => ctx.$update(!ctx.$get()) })
      .at((s) => s.items, 'array', {
        read: (ctx, index: number) => {
          expectTypeOf(ctx.state.$get()).toEqualTypeOf<string[]>();
          // @ts-expect-error the inferred row shape applies to context writes
          ctx.$update([1]);
          return ctx.$get()[index];
        },
      });
    const { useCogsState } = createCogsState({}, { plugins: [plugin] });
    const first = useCogsState('first');
    const second = useCogsState('second');
    expectTypeOf(first.items.$read(0)).toEqualTypeOf<string | undefined>();
    expectTypeOf(first.other.$read()).toEqualTypeOf<number>();
    expectTypeOf(first.name.$clean()).toEqualTypeOf<string>();
    second.flag.$invert();
    // @ts-expect-error the path is right but the target is wrong
    second.items.$read(0);
    // @ts-expect-error paths in other slices do not leak to this node
    second.flag.$clean();
  });
  it('keeps the signature of the first matching plugin', () => {
    const { createPlugin } = createPluginContext();
    const first = createPlugin('one').array({ summary: (ctx) => ctx.$get().length });
    const second = createPlugin('two').array({ summary: (_ctx, text: string) => text });
    const { useCogsState } = createCogsState({ names: ['Ada'] }, { plugins: [first, second] });
    const names = useCogsState('names');
    expectTypeOf(names.$summary()).toEqualTypeOf<number>();
    // @ts-expect-error a later plugin does not add an overload
    names.$summary('text');
  });
  it('tracks each target separately through lifecycle hooks and scoped handlers', () => {
    const { createPlugin } = createPluginContext();
    const start = createPlugin('catalog')
      .initialState(() => ({ catalog: { names: ['Ada'], active: true } }))
      .array({ count: (ctx) => ctx.$get().length });
    const plugin = start
      .onUpdate(() => {})
      .at((s) => s.names, { firstName: (ctx) => ctx.$get()[0] })
      .boolean({ invert: (ctx) => ctx.$update((value) => !value) })
      .root({ version: () => 1 });
    // @ts-expect-error array handlers were already registered on this branch
    plugin.array({});
    // @ts-expect-error root was already used too
    plugin.root({});
    start.root({ other: () => 2 });
    const { useCogsState } = createCogsState({}, { plugins: [plugin] });
    const catalog = useCogsState('catalog');
    expectTypeOf(catalog.names.$count()).toEqualTypeOf<number>();
    expectTypeOf(catalog.names.$firstName()).toEqualTypeOf<string | undefined>();
    expectTypeOf(catalog.$version()).toEqualTypeOf<number>();
    catalog.active.$invert();
    // @ts-expect-error a sibling branch has independent methods
    catalog.$other();
  });
});
