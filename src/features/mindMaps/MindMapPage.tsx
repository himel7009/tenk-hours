import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../components/Button';
import { usePersistentState } from '../../components/usePersistentState';
import type { MindMap, MindNodeId, MindTreeNode } from '../../domain/mindMaps';
import { useTrackerStore } from '../../store/trackerStore';
import { useMindTree } from '../progress/useMindMaps';
import { BranchDialog } from './BranchDialog';
import { MindMapDialog } from './MindMapDialog';
import { MindTree, ROOT } from './MindTree';
import styles from './mindMaps.module.css';

export function MindMapPage() {
  const { mapId } = useParams();
  const map = useTrackerStore((state) => state.mindMaps.find((m) => m.id === mapId));

  if (!map) {
    return (
      <div>
        <h1>This mind map no longer exists</h1>
        <p className={styles.missing}>
          <Link to="/mind-maps">Go to your mind maps</Link>
        </p>
      </div>
    );
  }
  return <MindMapDetail key={map.id} map={map} />;
}

interface Located {
  branch: MindTreeNode;
  parentTitle: string;
  isFirst: boolean;
  isLast: boolean;
}

/** Finds a branch in the tree, with what it grows from and where it sits. */
function locate(branches: MindTreeNode[], id: MindNodeId, parentTitle: string): Located | null {
  for (const [index, branch] of branches.entries()) {
    if (branch.node.id === id) {
      return { branch, parentTitle, isFirst: index === 0, isLast: index === branches.length - 1 };
    }
    const found = locate(branch.children, id, branch.node.title);
    if (found) return found;
  }
  return null;
}

function MindMapDetail({ map }: { map: MindMap }) {
  const tree = useMindTree(map);
  const navigate = useNavigate();
  const [editingMap, setEditingMap] = useState(false);
  const [editingId, setEditingId] = useState<MindNodeId | null>(null);
  /** Where the add field is open: the centre, a branch, or nowhere. */
  const [addingTo, setAddingTo] = useState<MindNodeId | typeof ROOT | null>(
    tree.total === 0 ? ROOT : null,
  );
  // Folded branches, remembered per map in this browser.
  const [foldedText, setFoldedText] = usePersistentState<string>(`tenk.mindFolded.${map.id}`, '');
  const folded = useMemo(() => new Set(foldedText.split(',').filter(Boolean)), [foldedText]);
  const toggleFold = useCallback(
    (id: MindNodeId) => {
      const next = new Set(folded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setFoldedText([...next].join(','));
    },
    [folded, setFoldedText],
  );
  const openAdd = useCallback(
    (id: MindNodeId | typeof ROOT) => {
      // A folded branch opens up so the new one shows.
      if (id !== ROOT && folded.has(id)) toggleFold(id);
      setAddingTo(id);
    },
    [folded, toggleFold],
  );

  const editing = editingId ? locate(tree.branches, editingId, map.title) : null;

  return (
    <div data-color={map.color}>
      <header className={styles.detailHeader}>
        <Link to="/mind-maps" className={styles.back}>
          Mind maps
        </Link>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>
            <span className={styles.titleIcon} aria-hidden="true">
              {map.icon}
            </span>
            {map.title}
          </h1>
          <div className={styles.headerActions}>
            <Button onClick={() => openAdd(ROOT)}>Add main branch</Button>
            {folded.size > 0 && (
              <Button variant="quiet" onClick={() => setFoldedText('')}>
                Open all
              </Button>
            )}
            <Button variant="quiet" onClick={() => setEditingMap(true)}>
              Edit map
            </Button>
          </div>
        </div>
        <p className={styles.summary}>
          {tree.total === 0
            ? 'Add the first branches growing from the middle. Press Enter after each one.'
            : `${tree.branches.length} main ${tree.branches.length === 1 ? 'branch' : 'branches'}, ${tree.total} in all, ${tree.done} explored. Tap a branch to edit it, or + to grow one from it.`}
        </p>
      </header>

      <MindTree
        map={map}
        tree={tree}
        folded={folded}
        addingTo={addingTo}
        onToggleFold={toggleFold}
        onOpenAdd={openAdd}
        onCloseAdd={() => setAddingTo(null)}
        onEdit={setEditingId}
      />

      {editing && (
        <BranchDialog
          key={editing.branch.node.id}
          branch={editing.branch}
          parentTitle={editing.parentTitle}
          isFirst={editing.isFirst}
          isLast={editing.isLast}
          onClose={() => setEditingId(null)}
          onAddBranch={() => openAdd(editing.branch.node.id)}
        />
      )}
      {editingMap && (
        <MindMapDialog
          map={map}
          branches={tree.total}
          onClose={() => setEditingMap(false)}
          onDeleted={() => void navigate('/mind-maps')}
        />
      )}
    </div>
  );
}
