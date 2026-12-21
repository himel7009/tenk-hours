import { useCallback } from 'react';
import type { MindNodeId } from '../../domain/mindMaps';
import { useToastStore } from '../../store/toastStore';
import { useTrackerStore } from '../../store/trackerStore';

/**
 * Deletes a branch and everything growing from it straight away, with an
 * Undo on the toast instead of a question first.
 */
export function useDeleteBranch(): (id: MindNodeId) => void {
  const deleteMindNode = useTrackerStore((state) => state.deleteMindNode);
  const restoreMindNodes = useTrackerStore((state) => state.restoreMindNodes);
  const toast = useToastStore((state) => state.show);

  return useCallback(
    (id) => {
      const removed = deleteMindNode(id);
      const top = removed.find((node) => node.id === id);
      if (!top) return;
      const below = removed.length - 1;
      toast(
        below === 0
          ? `Deleted ${top.title}`
          : `Deleted ${top.title} and ${below} ${below === 1 ? 'branch' : 'branches'} under it`,
        { label: 'Undo', run: () => restoreMindNodes(removed) },
      );
    },
    [deleteMindNode, restoreMindNodes, toast],
  );
}
