import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import { act, fireEvent, renderHook, render, screen } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';
import { createPluginContext, type MethodContext, type MethodPath } from '../../src/plugins';

import z from 'zod';

describe('Plugin methods and initial values', () => {
  beforeEach(resetState);

  it('should attach plugin chain methods by target and proxy path', () => {
    const calls: any[] = [];

    const { createPlugin } = createPluginContext({
      options: z.object({ bucketPrefix: z.string().optional() }),
    });

    const assets = {
      users: [{ profile: { image: 'avatar.png' } }],
      galleries: [{ images: ['one.png', 'two.png'] }],
      looseImages: ['loose.png'],
    };
    const chainPlugin = createPlugin('chainPlugin')
      .array({
        sendManyToS3: ({ state: files }, bucket: string) => {
          calls.push({
            method: 'sendManyToS3',
            bucket,
            path: files.$_path,
            value: files.$get(),
          });
          return `array:${bucket}`;
        },
      })
      .at((state: MethodPath<typeof assets>) => state.users.$.profile.image, {
        sendToS3: (ctx, bucket: string, prefix?: string) => {
          calls.push({
            method: 'sendToS3',
            bucket,
            prefix,
            path: ctx.path,
            value: ctx.$get(),
          });
          return { uploaded: true, bucket, prefix };
        },
      })
      .at((state: MethodPath<typeof assets>) => state.galleries.$.images, {
        sendGalleryToS3: ({ state: images, options }, bucket: string) => {
          calls.push({
            method: 'sendGalleryToS3',
            bucket,
            path: images.$_path,
            value: images.$get(),
          });
          return options?.bucketPrefix ?? 'none';
        },
      });

    const { useCogsState } = createCogsState({ assets }, { plugins: [chainPlugin] });

    const { result } = renderHook(() =>
      useCogsState('assets', {
        chainPlugin: { bucketPrefix: 'uploads' },
      }),
    );

    expect(result.current.looseImages.$sendManyToS3('bucket-a')).toBe('array:bucket-a');

    expect(result.current.users.$index(0).profile.image.$sendToS3('bucket-b', 'avatars')).toEqual({
      uploaded: true,
      bucket: 'bucket-b',
      prefix: 'avatars',
    });

    expect(result.current.galleries.$index(0).images.$sendGalleryToS3('bucket-c')).toBe('uploads');

    expect(calls).toEqual([
      {
        method: 'sendManyToS3',
        bucket: 'bucket-a',
        path: ['looseImages'],
        value: ['loose.png'],
      },
      {
        method: 'sendToS3',
        bucket: 'bucket-b',
        prefix: 'avatars',
        path: ['users', expect.any(String), 'profile', 'image'],
        value: 'avatar.png',
      },
      {
        method: 'sendGalleryToS3',
        bucket: 'bucket-c',
        path: ['galleries', expect.any(String), 'images'],
        value: ['one.png', 'two.png'],
      },
    ]);
  });

  it('resolves scoped, root, type, primitive and field handlers in order', () => {
    const { createPlugin } = createPluginContext();
    const editor = { title: 'Draft', active: true, count: 2, nested: { active: true }, items: [] };
    const plugin = createPlugin('labels')
      .at((s: MethodPath<typeof editor>) => s.nested.active, { label: () => 'path' })
      .field({ label: () => 'field' })
      .primitive({ label: () => 'primitive' })
      .string({ label: () => 'string' })
      .boolean({ label: () => 'boolean' })
      .object({ label: () => 'object' })
      .root({ label: () => 'root', snapshot: (ctx) => ctx.state });
    const { useCogsState } = createCogsState({ editor }, { plugins: [plugin] });
    const { result } = renderHook(() => useCogsState('editor'));
    const state = result.current;
    expect(state.$snapshot()).toBe(state);
    expect(state.$label()).toBe('root');
    expect(state.nested.$label()).toBe('object');
    expect(state.nested.active.$label()).toBe('path');
    expect(state.active.$label()).toBe('boolean');
    expect(state.title.$label()).toBe('string');
    expect(state.count.$label()).toBe('primitive');
    expect(state.items.$label()).toBe('field');
    expect(Reflect.get(state.nested, '$snapshot')).toBeUndefined();
  });

  it('scopes methods to dynamic keys and keeps live state and metadata in one context', () => {
    const { createPlugin } = createPluginContext();
    type Queue = { instances: Record<string, { status: string }> };
    const instance = (s: MethodPath<Queue>) => s.instances.$;
    const plugin = createPlugin('job')
      .at(instance, {
        machine: (ctx) => ({
          read: ctx.$get,
          set: (status: string) => {
            ctx.setFieldMetaData({ previous: ctx.$get().status });
            ctx.$update({ status });
          },
        }),
      })
      .at(instance, { previous: (ctx) => ctx.getFieldMetaData()?.previous });
    const { useCogsState } = createCogsState(
      {
        queue: {
          instances: { a: { status: 'ready' }, b: { status: 'ready' } },
          other: { status: 'ready' },
        },
      },
      { plugins: [plugin] },
    );
    const { result } = renderHook(() => useCogsState('queue'));
    const { instances, other } = result.current;
    const machine = instances.a.$machine();
    act(() => machine.set('running'));
    expect(machine.read()).toEqual({ status: 'running' });
    expect(instances.a.$previous()).toBe('ready');
    expect(instances.b.$previous()).toBeUndefined();
    expect(Reflect.get(other, '$machine')).toBeUndefined();
  });

  it('passes the exact array proxy to a plugin and keeps its filtered and sorted rows editable', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('directory').array({
      inspect: ({ state }) => state,
      table: ({ state: companies }: MethodContext<{ name: string; active: boolean }[]>) =>
        companies
          .$filter((row) => row.active)
          .$list((row) => (
            <button onClick={() => row.name.$update('Updated')}>{row.name.$get()}</button>
          )),
    });
    const { useCogsState } = createCogsState(
      {
        directory: {
          companies: [
            { name: 'Zulu', active: true },
            { name: 'Inactive', active: false },
            { name: 'Alpha', active: true },
            { name: 'Omitted', active: true },
          ],
        },
      },
      { plugins: [plugin] },
    );
    const { result } = renderHook(() => useCogsState('directory'));
    const view = result.current.companies
      .$filter((row) => row.name !== 'Omitted')
      .$sort((a, b) => a.name.localeCompare(b.name));

    expect(view.$inspect()).toBe(view);
    expect(view.$getPluginContext('directory').state).toBe(view);
    render(view.$table());
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Alpha',
      'Zulu',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(result.current.companies.$get().map((row) => row.name)).toEqual([
      'Zulu',
      'Inactive',
      'Updated',
      'Omitted',
    ]);
  });

  it('keeps separate transforms when two plugin views initially contain the same rows', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('filterViews').array({
      renderNames: ({ state: rows }: MethodContext<string[]>) =>
        rows.$list((row) => <li>{row.$get()}</li>),
    });
    const { useCogsState } = createCogsState({ names: ['Amber'] }, { plugins: [plugin] });
    const { result } = renderHook(() => useCogsState('names'));
    const startsWithA = result.current.$filter((name) => name.startsWith('A'));
    const containsM = result.current.$filter((name) => name.includes('m'));

    render(
      <>
        <ul aria-label="Starts with A">{startsWithA.$renderNames()}</ul>
        <ul aria-label="Contains m">{containsM.$renderNames()}</ul>
      </>,
    );
    act(() => result.current.$insert('Apricot'));
    expect(screen.getByRole('list', { name: 'Starts with A' }).textContent).toBe('AmberApricot');
    expect(screen.getByRole('list', { name: 'Contains m' }).textContent).toBe('Amber');
  });

  it('should attach custom methods from multiple plugins', () => {
    const { createPlugin: createUploadPlugin } = createPluginContext();
    const { createPlugin: createAuditPlugin } = createPluginContext();

    const uploadPlugin = createUploadPlugin('upload').object({
      upload: (ctx, bucket: string) => ({
        bucket,
        path: ctx.path,
      }),
    });
    const auditPlugin = createAuditPlugin('audit').object({
      recordAudit: (ctx, eventId: number) => ({
        eventId,
        pluginName: ctx.pluginName,
      }),
    });
    const plugins = [uploadPlugin, auditPlugin];

    const { useCogsState } = createCogsState({ assets: { image: 'avatar.png' } }, { plugins });
    const { result } = renderHook(() => useCogsState('assets'));

    expect(result.current.$upload('images')).toEqual({
      bucket: 'images',
      path: [],
    });
    expect(result.current.$recordAudit(42)).toEqual({
      eventId: 42,
      pluginName: 'audit',
    });
  });

  it('should leave real state fields ahead of plugin chain methods', () => {
    const { createPlugin } = createPluginContext({
      options: z.object({}),
    });

    const chainPlugin = createPlugin('chainPlugin').object({
      sendToS3: () => 'plugin-method',
    });

    const { useCogsState } = createCogsState(
      {
        assets: {
          image: {
            sendToS3: 'real-field',
          },
        },
      },
      { plugins: [chainPlugin] },
    );

    const { result } = renderHook(() =>
      useCogsState('assets', {
        chainPlugin: {},
      }),
    );

    expect(result.current.image.sendToS3.$get()).toBe('real-field');
  });

  it('should allow plugins with no options schema', () => {
    const { createPlugin } = createPluginContext();

    const noOptionsPlugin = createPlugin('noOptionsPlugin').object({
      initialise: (ctx, value: Record<string, any>) => {
        ctx.$update(value);
        return ctx.$get();
      },
    });

    const { useCogsState } = createCogsState(
      {
        draftUser: {},
      },
      { plugins: [noOptionsPlugin] },
    );

    const { result } = renderHook(() => useCogsState('draftUser'));

    expect(
      result.current.$initialise({
        name: 'Ada',
      }),
    ).toEqual({
      name: 'Ada',
    });
  });

  it('should contribute initialState keys from plugin when user passes {}', () => {
    const { createPlugin } = createPluginContext();

    const taskManagerPlugin = createPlugin('taskManager').initialState(() => ({
      tasks: [] as Array<{ id: number; title: string; done: boolean }>,
      filter: 'all' as string,
    }));

    const { useCogsState } = createCogsState(
      {},
      {
        plugins: [taskManagerPlugin],
      },
    );

    const TestComponent = () => {
      const tasks = useCogsState('tasks');
      /*const tasks: StateObject<{
    id: number;
    title: string;
    done: boolean;
}[], []>*/
      return <div data-testid="tasks">{tasks.$get().length}</div>;
    };

    render(<TestComponent />);
    expect(screen.getByTestId('tasks')).toHaveTextContent('0');
  });

  it('should allow user initialState to override plugin initialState', () => {
    const { createPlugin } = createPluginContext();

    const formPlugin = createPlugin('formPrefs').initialState(() => ({
      theme: 'dark',
      fontSize: 14,
    }));

    const { useCogsState } = createCogsState(
      {
        theme: 'light',
      },
      {
        plugins: [formPlugin],
      },
    );

    const TestComponent = () => {
      const theme = useCogsState('theme'); //const theme: StateObject<string, []>
      const fontSize = useCogsState('fontSize');
      return (
        <div>
          <span data-testid="theme">{theme.$get()}</span>
          <span data-testid="fontSize">{fontSize.$get()}</span>
        </div>
      );
    };

    render(<TestComponent />);
    expect(screen.getByTestId('theme')).toHaveTextContent('light');
    expect(screen.getByTestId('fontSize')).toHaveTextContent('14');
  });
  it('checks both path and target, falling back to the matching group', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('mixed')
      .initialState(() => ({
        first: { items: ['Ada'], other: ['Grace'] },
        second: { items: 42 },
      }))
      .array({ label: () => 'all arrays' })
      .number({ label: () => 'number' })
      .at((s) => s.items, 'array', {
        label: () => 'items array',
        head: (ctx) => ctx.state.$get()[0],
      });
    const { useCogsState } = createCogsState({}, { plugins: [plugin] });
    const { result } = renderHook(() => ({
      first: useCogsState('first'),
      second: useCogsState('second'),
    }));
    const { first, second } = result.current;
    expect(first.items.$label()).toBe('items array');
    expect(first.items.$head()).toBe('Ada');
    expect(first.other.$label()).toBe('all arrays');
    expect(second.items.$label()).toBe('number');
    expect(Reflect.get(second.items, '$head')).toBeUndefined();
  });

  it('rejects invalid replacement values from JavaScript before writing', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('updates').array({
      replace: (ctx, value: any) => ctx.$update(value),
    });
    const { useCogsState } = createCogsState({ items: ['A'] }, { plugins: [plugin] });
    const { result } = renderHook(() => useCogsState('items'));
    expect(() => result.current.$replace(1)).toThrow(/array/);
    expect(() => result.current.$replace(() => 1)).toThrow(/array/);
    expect(result.current.$get()).toEqual(['A']);
    act(() => {
      result.current.$replace((old: string[]) => [...old, 'B']);
    });
    expect(result.current.$get()).toEqual(['A', 'B']);
  });

  it('rejects built-in names in JavaScript plugins too', () => {
    const { createPlugin } = createPluginContext();
    const raw: any = createPlugin('invalid');
    expect(() => raw.array({ update: () => 1 })).toThrow(/\$update/);
    expect(() => raw.at((s: any) => s.items, 'array', { filter: () => 1 })).toThrow(/\$filter/);
  });
  it('keeps target registrations independent when branching from a shared builder', () => {
    const { createPlugin } = createPluginContext();
    const shared = createPlugin('catalog').array({ count: (ctx) => ctx.$get().length });
    const branch = shared.onUpdate(() => {}).root({ version: () => 1 });
    expect(shared).not.toHaveProperty('array');
    expect(shared).toHaveProperty('root');
    expect(branch).not.toHaveProperty('root');
    expect(branch).not.toHaveProperty('array');
    expect(branch).toHaveProperty('object');
    expect(branch.chainMethods?.groups.array).toBe(shared.chainMethods?.groups.array);
    const { useCogsState } = createCogsState(
      { catalog: { names: ['Ada'] } },
      { plugins: [branch] },
    );
    const { result } = renderHook(() => useCogsState('catalog'));
    expect(result.current.$version()).toBe(1);
    expect(result.current.names.$count()).toBe(1);
  });
});
