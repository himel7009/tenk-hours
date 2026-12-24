import type { ReactNode } from 'react';

export interface NavItem {
  to: string;
  label: string;
  /** Paths, besides its own and those under it, that light the item up. */
  also?: string[];
  icon: ReactNode;
}

export const TODAY: NavItem = {
  to: '/',
  label: 'Today',
  icon: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
};
export const TRACKERS: NavItem = {
  to: '/skills',
  label: 'Skills & habits',
  also: ['/bad-habits'],
  icon: (
    <path d="M4 6l1.5 1.5L8 5M4 12.5L5.5 14 8 11.5M4 19l1.5 1.5L8 18M12 6.5h8M12 13h8M12 19.5h8" />
  ),
};
export const PROGRESS: NavItem = {
  to: '/report',
  label: 'Progress',
  icon: <path d="M4 20h16M7 16v-4M12 16V5M17 16V9" />,
};
export const MONEY: NavItem = {
  to: '/money',
  label: 'Money',
  icon: <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3M16 13.5h.01" />,
};
export const MORE: NavItem = {
  to: '/more',
  label: 'More',
  also: ['/library', '/mind-maps', '/settings', '/guide', '/privacy'],
  icon: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
};

/** The header on wide screens: the everyday pages, the extra tools, settings. */
export const HEADER_GROUPS: Pick<NavItem, 'to' | 'label' | 'also'>[][] = [
  [TODAY, TRACKERS, PROGRESS],
  [MONEY, { to: '/library', label: 'Library' }, { to: '/mind-maps', label: 'Mind maps' }],
  [{ to: '/settings', label: 'Settings' }],
];

/** The bar at the bottom of phones and tablets. */
export const BOTTOM_BAR = [TODAY, TRACKERS, PROGRESS, MONEY, MORE];

const isUnder = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function isCurrent(item: Pick<NavItem, 'to' | 'also'>, path: string): boolean {
  if (item.to === '/') return path === '/';
  return [item.to, ...(item.also ?? [])].some((base) => isUnder(path, base));
}
