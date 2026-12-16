/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode } from 'react';
import type { IconType } from '@elastic/eui';

export const POPOVER_WIDTH_PX = 360;
export const SELECTABLE_ROW_HEIGHT_PX = 40;

export interface SpaceItem {
  id: string;
  name: string;
  /** Render function for the space avatar. Accepts EUI avatar size. */
  avatar?: (size: 's' | 'l') => ReactElement;
  /** Optional solution badge or metadata shown alongside. */
  badge?: ReactNode;
  /** Solution name (e.g. "Security", "Observability"). Used to derive labels and icons. */
  solution?: string;
  /** Solution icon type (e.g. "logoSecurity"). Used for trigger button and environment row avatar. */
  solutionIcon?: IconType;
}

export interface ContextSwitcherSpacesConfig {
  /** The currently active space. */
  active: SpaceItem;
  /** All available spaces (including the active one). */
  items: SpaceItem[];
  /** Called when user selects a space. */
  onSelect: (spaceId: string, event: MouseEvent | KeyboardEvent) => void;
  /** Optional search config. */
  search?: { placeholder?: string; threshold?: number };
  /** Header action (e.g. "Manage" button). */
  headerAction?: ActionConfig;
  /** Footer action (e.g. "Create space"). */
  footerAction?: ActionConfig;
  isLoading?: boolean;
}

export interface ProjectItem {
  id: string;
  name: string;
  /** Optional badge shown at the end of the row (e.g. the project's solution). */
  badge?: ReactNode;
  /** Marks the project the user is in. */
  isCurrent?: boolean;
  /** A disabled project is listed but cannot be selected (e.g. it has no Kibana URL). */
  disabled?: boolean;
}

export interface ContextSwitcherProjectsConfig {
  items: ProjectItem[];
  isLoading?: boolean;
  /** Called when the user selects a project other than the current one. */
  onSelect: (projectId: string, event: MouseEvent | KeyboardEvent) => void;
}

export interface ContextSwitcherEnvironmentConfig {
  /** Determines static labels (e.g. "My projects" vs "My deployments"). */
  environmentType: 'project' | 'deployment';
  name: string;
  /** Submenu link items (e.g. "Manage project", "View all deployments"). */
  submenuItems: LinksListItem[];
  /** Submenu footer action (e.g. "Create project"). */
  submenuFooterAction?: ActionConfig;
  /**
   * Projects listed in the submenu above the links. The list is hidden while it is empty and not
   * loading, so a failed load leaves only the links.
   */
  projects?: ContextSwitcherProjectsConfig;
  /** Called each time the submenu opens, e.g. to load `projects` lazily. */
  onSubmenuOpen?: () => void;
}

export interface ContextSwitcherProps {
  /** Active space info + full list of spaces. */
  spaces: ContextSwitcherSpacesConfig;
  /**
   * If provided, enables the root menu with an environment row
   * (project or deployment) + submenu navigation.
   * When absent, the popover shows only the spaces list.
   */
  environmentContext?: ContextSwitcherEnvironmentConfig;
  /** Optional footer links (e.g. "Connection details", "Manage deployments"). */
  footerLinks?: LinksListItem[];
  /** Called when the popover opens. */
  onOpen?: () => void;
}

export interface LinksListItem {
  id: string;
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  external?: boolean;
  disabled?: boolean;
  iconType?: IconType;
  ['data-test-subj']?: string;
}

export interface ActionConfig {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
  external?: boolean;
  disabled?: boolean;
  ['data-test-subj']?: string;
}

export interface ContextRowModel {
  id: string;
  label: ReactNode;
  value?: ReactNode;
  prepend?: ReactElement;
  disabled?: boolean;
  ariaLabel?: string;
  ['data-test-subj']?: string;
}
