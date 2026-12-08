import type { FlatConfig } from './types';

import { plugin } from './plugin';

const DOC_COMMENT_MAX_LINES = 3;

export const COMMENT_RULE_NAMES: readonly string[] = [
  'no-comments',
  'doc-comment-public-only',
  'doc-comment-max-lines',
];

/** Flat-config block for COMMENTS-1: no code comments, short doc comments on public members only. */
export const commentsConfig: FlatConfig = {
  plugins: { '@dloizides': plugin as unknown as NonNullable<FlatConfig['plugins']>[string] },
  rules: {
    '@dloizides/no-comments': 'error',
    '@dloizides/doc-comment-public-only': 'error',
    '@dloizides/doc-comment-max-lines': ['error', { max: DOC_COMMENT_MAX_LINES }],
  },
};

export const ROW_ACTION_RULE_NAMES: readonly string[] = ['single-row-action-source'];

/** Flat-config block for row actions: RowActionGroup actions come from one shared defineRowActions set. */
export const rowActionsConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/single-row-action-source': 'error',
  },
};

export const GAME_RULE_NAMES: readonly string[] = ['game-menu-focusable'];

/** The game preset: menus stay walkable with arrow keys and a controller (NAV-1). Game repos only. */
export const gameConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/game-menu-focusable': 'error',
  },
};

export const API_RULE_NAMES: readonly string[] = ['no-raw-backend-fetch'];

/** PAT-API-1: the backend is called through the shared client or generated hooks, never raw fetch/axios. */
export const apiConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/no-raw-backend-fetch': 'error',
  },
};

export const REUSE_RULE_NAMES: readonly string[] = ['no-reimplemented-package'];

/** QUAL-ADOPT-1: app code may not re-implement a capability a shared @dloizides package provides. Opt-in. */
export const reuseConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/no-reimplemented-package': 'error',
  },
};

/** The recommended flat-config block: every rule the pack enables by default, at error. */
export const recommendedConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: { ...commentsConfig.rules, ...rowActionsConfig.rules, ...apiConfig.rules },
};

export const FOCUS_RULE_NAMES: readonly string[] = ['explicit-initial-focus'];

/** FOCUS-1: a game menu or dialog names the control focused on open. Opt-in, not part of recommendedConfig. */
export const focusConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/explicit-initial-focus': 'error',
  },
};

export const COMPOSE_RULE_NAMES: readonly string[] = ['max-component-props'];

/** UI-COMPOSE-1: a component stays small and composes with slots. Opt-in; pass `frozen` for existing over-limit ones. */
export const composeConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/max-component-props': 'error',
  },
};

export const PRIMITIVE_RULE_NAMES: readonly string[] = ['no-raw-primitive'];

/** UI-PKG-FIRST-1: app code never uses a raw primitive a ui-* part wraps. Opt-in; pass `frozen` for existing uses. */
export const primitivesConfig: FlatConfig = {
  plugins: commentsConfig.plugins,
  rules: {
    '@dloizides/no-raw-primitive': 'error',
  },
};
