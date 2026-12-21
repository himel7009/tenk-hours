import { useMemo } from 'react';
import {
  buildMindTree,
  summarizeMindMaps,
  type MindMap,
  type MindMapSummary,
  type MindTree,
} from '../../domain/mindMaps';
import { useTrackerStore } from '../../store/trackerStore';

/** Every mind map with its branch counts, newest first. */
export function useMindMapSummaries(): MindMapSummary[] {
  const maps = useTrackerStore((state) => state.mindMaps);
  const nodes = useTrackerStore((state) => state.mindNodes);
  return useMemo(() => summarizeMindMaps(maps, nodes), [maps, nodes]);
}

/** One map's branches as a tree, with counts on every branch. */
export function useMindTree(map: MindMap): MindTree {
  const nodes = useTrackerStore((state) => state.mindNodes);
  return useMemo(() => buildMindTree(map, nodes), [map, nodes]);
}
