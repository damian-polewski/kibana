/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React, { useCallback, useMemo, useState } from 'react';

import type { ContextSwitcherProjectsConfig } from '@kbn/context-switcher-components';
import type { CoreStart } from '@kbn/core/public';
import { useQuery } from '@kbn/react-query';

import type { Space } from '../../../common';
import { SpaceSolutionBadge } from '../../space_solution_badge';

/** Served by the serverless plugin. */
export const SERVERLESS_PROJECTS_PATH = '/internal/serverless/projects';

export const SERVERLESS_PROJECTS_QUERY_KEY = ['serverlessProjects'];

type ServerlessProjectType = 'elasticsearch' | 'observability' | 'security' | 'vectordb';

/** A project as `GET /internal/serverless/projects` returns it. */
export interface ServerlessProject {
  type: ServerlessProjectType;
  id: string;
  name: string;
  kibana_url?: string;
}

interface ServerlessProjectsResponse {
  projects: ServerlessProject[];
}

const PROJECT_TYPE_TO_SOLUTION: Record<ServerlessProjectType, NonNullable<Space['solution']>> = {
  elasticsearch: 'es',
  observability: 'oblt',
  security: 'security',
  vectordb: 'vectordb',
};

const openProject = (
  url: string,
  event: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }
) => {
  if (event.shiftKey) {
    window.open(url);
  } else if (event.ctrlKey || event.metaKey) {
    window.open(url, '_blank');
  } else {
    window.location.assign(url);
  }
};

/**
 * Lists the user's serverless projects for the context switcher. The list loads the first time
 * `onSubmenuOpen` is called and is kept for the life of the page. A failed load yields no items.
 */
export const useServerlessProjects = ({
  http,
  isServerless,
  currentProjectId,
}: {
  http: CoreStart['http'];
  isServerless?: boolean;
  currentProjectId?: string;
}): { projects?: ContextSwitcherProjectsConfig; onSubmenuOpen?: () => void } => {
  const [isRequested, setIsRequested] = useState(false);

  const { data, isFetching } = useQuery({
    queryKey: SERVERLESS_PROJECTS_QUERY_KEY,
    queryFn: () => http.get<ServerlessProjectsResponse>(SERVERLESS_PROJECTS_PATH),
    enabled: !!isServerless && isRequested,
    staleTime: Infinity,
    retry: false,
  });

  const onSubmenuOpen = useCallback(() => setIsRequested(true), []);

  const projectList = data?.projects;

  const onSelect = useCallback<ContextSwitcherProjectsConfig['onSelect']>(
    (projectId, event) => {
      const url = projectList?.find(({ id }) => id === projectId)?.kibana_url;
      if (url) {
        openProject(url, event);
      }
    },
    [projectList]
  );

  const projects = useMemo((): ContextSwitcherProjectsConfig | undefined => {
    if (!isServerless) return undefined;

    const items = (projectList ?? []).map(({ id, name, type, kibana_url: kibanaUrl }) => {
      const isCurrent = id === currentProjectId;
      return {
        id,
        name,
        isCurrent,
        disabled: !isCurrent && !kibanaUrl,
        badge: <SpaceSolutionBadge solution={PROJECT_TYPE_TO_SOLUTION[type]} />,
      };
    });

    return { items, isLoading: isFetching && !projectList, onSelect };
  }, [currentProjectId, isFetching, isServerless, onSelect, projectList]);

  return isServerless ? { projects, onSubmenuOpen } : {};
};
