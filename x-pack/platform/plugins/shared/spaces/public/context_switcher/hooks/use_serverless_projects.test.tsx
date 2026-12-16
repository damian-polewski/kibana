/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import React from 'react';

import { httpServiceMock } from '@kbn/core-http-browser-mocks';
import { QueryClient, QueryClientProvider } from '@kbn/react-query';

import type { ServerlessProject } from './use_serverless_projects';
import { SERVERLESS_PROJECTS_PATH, useServerlessProjects } from './use_serverless_projects';

const PROJECTS: ServerlessProject[] = [
  { type: 'elasticsearch', id: 'current', name: 'Current', kibana_url: 'https://current.kb.test' },
  { type: 'observability', id: 'other', name: 'Other', kibana_url: 'https://other.kb.test' },
  { type: 'security', id: 'no-url', name: 'No URL' },
];

const NO_MODIFIERS = { shiftKey: false, ctrlKey: false, metaKey: false };

describe('useServerlessProjects', () => {
  const originalLocation = window.location;
  let openSpy: jest.SpyInstance;
  let assignMock: jest.Mock;

  beforeEach(() => {
    openSpy = jest.spyOn(window, 'open').mockReturnValue(null);
    assignMock = jest.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, assign: assignMock },
    });
  });

  afterEach(() => {
    openSpy.mockRestore();
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  const setup = ({
    isServerless = true,
    response = Promise.resolve({ projects: PROJECTS }),
  }: { isServerless?: boolean; response?: Promise<unknown> } = {}) => {
    const http = httpServiceMock.createStartContract();
    http.get.mockReturnValue(response as ReturnType<typeof http.get>);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 0 } },
      // The failed-request test rejects on purpose; keep react-query from logging it.
      logger: { log: () => {}, warn: () => {}, error: () => {} },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const hook = renderHook(
      () => useServerlessProjects({ http, isServerless, currentProjectId: 'current' }),
      { wrapper }
    );
    return { http, ...hook };
  };

  const openAndLoad = async (result: ReturnType<typeof setup>['result']) => {
    act(() => result.current.onSubmenuOpen?.());
    await waitFor(() => expect(result.current.projects?.items).toHaveLength(PROJECTS.length));
  };

  it('returns nothing when not serverless', () => {
    const { result, http } = setup({ isServerless: false });

    expect(result.current).toEqual({});
    expect(http.get).not.toHaveBeenCalled();
  });

  it('does not load the projects until the submenu opens', () => {
    const { result, http } = setup();

    expect(http.get).not.toHaveBeenCalled();
    expect(result.current.projects).toEqual(
      expect.objectContaining({ items: [], isLoading: false })
    );
  });

  it('loads the projects once when the submenu opens', async () => {
    const { result, http } = setup();

    await openAndLoad(result);
    act(() => result.current.onSubmenuOpen?.());

    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledWith(SERVERLESS_PROJECTS_PATH);
  });

  it('reports loading while the request is in flight', async () => {
    const { result } = setup({ response: new Promise(() => {}) });

    act(() => result.current.onSubmenuOpen?.());

    await waitFor(() => expect(result.current.projects?.isLoading).toBe(true));
  });

  it('marks the current project and disables a project without a Kibana URL', async () => {
    const { result } = setup();

    await openAndLoad(result);

    expect(result.current.projects?.items).toEqual([
      expect.objectContaining({ id: 'current', name: 'Current', isCurrent: true, disabled: false }),
      expect.objectContaining({ id: 'other', name: 'Other', isCurrent: false, disabled: false }),
      expect.objectContaining({ id: 'no-url', name: 'No URL', isCurrent: false, disabled: true }),
    ]);
  });

  it('yields no projects when the request fails', async () => {
    const { result, http } = setup({ response: Promise.reject(new Error('Bad Gateway')) });

    act(() => result.current.onSubmenuOpen?.());

    await waitFor(() => expect(http.get).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.projects?.isLoading).toBe(false));
    expect(result.current.projects?.items).toEqual([]);
  });

  it("opens the selected project's Kibana in the same tab", async () => {
    const { result } = setup();
    await openAndLoad(result);

    result.current.projects?.onSelect('other', NO_MODIFIERS as React.MouseEvent);

    expect(assignMock).toHaveBeenCalledWith('https://other.kb.test');
    expect(openSpy).not.toHaveBeenCalled();
  });

  it.each([
    ['cmd', { metaKey: true }, ['https://other.kb.test', '_blank']],
    ['ctrl', { ctrlKey: true }, ['https://other.kb.test', '_blank']],
    ['shift', { shiftKey: true }, ['https://other.kb.test']],
  ])('opens a new tab or window on %s click', async (_label, modifier, expected) => {
    const { result } = setup();
    await openAndLoad(result);

    result.current.projects?.onSelect('other', {
      ...NO_MODIFIERS,
      ...modifier,
    } as React.MouseEvent);

    expect(openSpy).toHaveBeenCalledWith(...expected);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('does not navigate for a project without a Kibana URL', async () => {
    const { result } = setup();
    await openAndLoad(result);

    result.current.projects?.onSelect('no-url', NO_MODIFIERS as React.MouseEvent);

    expect(assignMock).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
