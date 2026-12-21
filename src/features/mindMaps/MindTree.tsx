import { useState, type FormEvent } from 'react';
import {
  MIND_NODE_TITLE_MAX,
  type MindMap,
  type MindNodeId,
  type MindTree as Tree,
  type MindTreeNode,
} from '../../domain/mindMaps';
import { useTrackerStore } from '../../store/trackerStore';
import styles from './mindMaps.module.css';

/** Stands for the centre of the map where an add field can open. */
export const ROOT = 'root' as const;
type AddTarget = MindNodeId | typeof ROOT;

interface MindTreeProps {
  map: MindMap;
  tree: Tree;
  folded: Set<MindNodeId>;
  addingTo: AddTarget | null;
  onToggleFold: (id: MindNodeId) => void;
  onOpenAdd: (id: AddTarget) => void;
  onCloseAdd: () => void;
  onEdit: (id: MindNodeId) => void;
}

/**
 * The map drawn left to right: the idea in the middle on the left, its
 * branches to the right of it, and their branches further right. Wide maps
 * scroll sideways inside their panel.
 */
export function MindTree({
  map,
  tree,
  folded,
  addingTo,
  onToggleFold,
  onOpenAdd,
  onCloseAdd,
  onEdit,
}: MindTreeProps) {
  const showChildren = tree.branches.length > 0 || addingTo === ROOT;
  const shared = { map, folded, addingTo, onToggleFold, onOpenAdd, onCloseAdd, onEdit };

  return (
    <div className={styles.treePanel}>
      <div className={styles.tree} role="group" aria-label={`${map.title} mind map`}>
        <div className={styles.rootRow}>
          <div className={styles.node}>
            <span className={styles.centre}>
              <span aria-hidden="true">{map.icon}</span>
              {map.title}
            </span>
            <AddButton
              label={`Add a main branch to ${map.title}`}
              onClick={() => onOpenAdd(ROOT)}
            />
          </div>
          {showChildren && (
            <ul className={styles.children}>
              {tree.branches.map((branch) => (
                <Branch key={branch.node.id} branch={branch} {...shared} />
              ))}
              {addingTo === ROOT && (
                <li className={styles.item}>
                  <AddField
                    mapId={map.id}
                    parentId={null}
                    parentTitle={map.title}
                    onClose={onCloseAdd}
                  />
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

type BranchProps = Omit<MindTreeProps, 'tree'> & { branch: MindTreeNode };

function Branch({ branch, ...shared }: BranchProps) {
  const { map, folded, addingTo, onToggleFold, onOpenAdd, onCloseAdd, onEdit } = shared;
  const { node, children, descendants, descendantsDone } = branch;
  const updateMindNode = useTrackerStore((state) => state.updateMindNode);
  const isFolded = folded.has(node.id) && children.length > 0;
  const adding = addingTo === node.id;
  const showChildren = !isFolded && (children.length > 0 || adding);

  return (
    <li className={styles.item} data-color={branch.color} data-depth={Math.min(branch.depth, 3)}>
      <div className={styles.node}>
        <button
          type="button"
          className={styles.tick}
          aria-pressed={node.done}
          aria-label={node.done ? `${node.title} is explored` : `Mark ${node.title} explored`}
          title={node.done ? 'Explored' : 'Mark explored'}
          onClick={() => updateMindNode(node.id, { done: !node.done })}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.pill}
          data-done={node.done || undefined}
          onClick={() => onEdit(node.id)}
        >
          <span className={styles.pillTitle}>{node.title}</span>
          {node.note && <span className={styles.noteMark} aria-label="Has a note" />}
          {descendants > 0 && (
            <span className={`${styles.count} tabular`}>
              {descendantsDone}/{descendants}
            </span>
          )}
        </button>
        {children.length > 0 && (
          <button
            type="button"
            className={styles.fold}
            aria-expanded={!isFolded}
            aria-label={isFolded ? `Show what grows from ${node.title}` : `Fold ${node.title}`}
            title={isFolded ? 'Show branches' : 'Fold branches'}
            onClick={() => onToggleFold(node.id)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" data-folded={isFolded || undefined}>
              <path d="M10 3.5L5.5 8l4.5 4.5" />
            </svg>
          </button>
        )}
        <AddButton label={`Add a branch to ${node.title}`} onClick={() => onOpenAdd(node.id)} />
      </div>
      {showChildren && (
        <ul className={styles.children}>
          {children.map((child) => (
            <Branch key={child.node.id} branch={child} {...shared} />
          ))}
          {adding && (
            <li className={styles.item}>
              <AddField
                mapId={map.id}
                parentId={node.id}
                parentTitle={node.title}
                onClose={onCloseAdd}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={styles.add} aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 3v10M3 8h10" />
      </svg>
    </button>
  );
}

/**
 * Names a new branch. Enter adds it and keeps the field open for the next
 * one, so a list of places goes in quickly. Escape, or leaving it empty,
 * closes it.
 */
function AddField({
  mapId,
  parentId,
  parentTitle,
  onClose,
}: {
  mapId: string;
  parentId: MindNodeId | null;
  parentTitle: string;
  onClose: () => void;
}) {
  const addMindNode = useTrackerStore((state) => state.addMindNode);
  const [title, setTitle] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '') {
      onClose();
      return;
    }
    if (addMindNode(mapId, parentId, title)) setTitle('');
  };

  return (
    <form className={styles.addField} onSubmit={submit}>
      <input
        className={styles.addInput}
        aria-label={`New branch from ${parentTitle}`}
        placeholder={`Branch from ${parentTitle}`}
        maxLength={MIND_NODE_TITLE_MAX}
        autoFocus
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            // Keep Escape from also closing a dialog behind it.
            event.stopPropagation();
            onClose();
          }
        }}
        onBlur={() => {
          if (title.trim() === '') onClose();
        }}
      />
      <button type="submit" className={styles.addSubmit}>
        {title.trim() === '' ? 'Done' : 'Add'}
      </button>
    </form>
  );
}
