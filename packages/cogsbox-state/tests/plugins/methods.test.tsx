import { resetState } from '../fixtures/reset';
import { describe, it, expect, beforeEach } from 'vitest';
import { act, fireEvent, renderHook, render, screen } from '@testing-library/react';
import { createCogsState, type StateObject } from '../../src/CogsState';
import { createPluginContext } from '../../src/plugins';

import z from 'zod';

describe('Plugin methods and initial values', () => {
  beforeEach(resetState);

  it('should attach plugin chain methods by target and proxy path', () => {
    const calls: any[] = [];

    const { createPlugin } = createPluginContext({
      options: z.object({ bucketPrefix: z.string().optional() }),
    });

    const chainPlugin = createPlugin('chainPlugin').methods(({ array, path }) => ({
      sendManyToS3: array((files, bucket: string) => {
        calls.push({
          method: 'sendManyToS3',
          bucket,
          path: files.$_path,
          value: files.$get(),
        });
        return `array:${bucket}`;
      }),
      sendToS3: path((state) => state.users.$.profile.image)(
        (ctx, bucket: string, prefix?: string) => {
          calls.push({
            method: 'sendToS3',
            bucket,
            prefix,
            path: ctx.path,
            value: ctx.$get(),
          });
          return { uploaded: true, bucket, prefix };
        },
      ),
      sendGalleryToS3: path((state) => state.galleries.$.images).array((images, bucket: string) => {
        calls.push({
          method: 'sendGalleryToS3',
          bucket,
          path: images.$_path,
          value: images.$get(),
        });
        return images.$getPluginContext('chainPlugin').options?.bucketPrefix ?? 'none';
      }),
    }));

    const { useCogsState } = createCogsState(
      {
        assets: {
          users: [{ profile: { image: 'avatar.png' } }],
          galleries: [{ images: ['one.png', 'two.png'] }],
          looseImages: ['loose.png'],
        },
      },
      { plugins: [chainPlugin] },
    );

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

  it('passes the exact array proxy to a plugin and keeps its filtered and sorted rows editable', () => {
    const { createPlugin } = createPluginContext();
    const plugin = createPlugin('directory').methods(({ array }) => ({
      inspect: array((companies) => companies),
      table: array((companies: StateObject<{ name: string; active: boolean }[]>) =>
        companies
          .$filter((row) => row.active)
          .$list((row) => (
            <button onClick={() => row.name.$update('Updated')}>{row.name.$get()}</button>
          )),
      ),
    }));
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
    const plugin = createPlugin('filterViews').methods(({ array }) => ({
      renderNames: array((rows: StateObject<string[]>) =>
        rows.$list((row) => <li>{row.$get()}</li>),
      ),
    }));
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

    const uploadPlugin = createUploadPlugin('upload').methods(({ object }) => ({
      upload: object((ctx, bucket: string) => ({
        bucket,
        path: ctx.path,
      })),
    }));
    const auditPlugin = createAuditPlugin('audit').methods(({ object }) => ({
      recordAudit: object((ctx, eventId: number) => ({
        eventId,
        pluginName: ctx.pluginName,
      })),
    }));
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

    const chainPlugin = createPlugin('chainPlugin').methods(({ object }) => ({
      sendToS3: object(() => 'plugin-method'),
    }));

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

    const noOptionsPlugin = createPlugin('noOptionsPlugin').methods(({ object }) => ({
      initialise: object((ctx, value: Record<string, any>) => {
        ctx.$update(value);
        return ctx.$get();
      }),
    }));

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
});
