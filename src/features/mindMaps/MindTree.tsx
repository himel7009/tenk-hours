import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import {
  MIND_NODE_TITLE_MAX,
  type MindMap,
  type MindNodeId,
  type MindTree as Tree,
  type MindTreeNode,
} from '../../domain/mindMaps';
import type { SkillColor } from '../../domain/types';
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

interface Link {
  key: string;
  d: string;
  tip: string;
  color: string | undefined;
}

/**
 * Draws the curved links: from the right edge of each node's out point to
 * the left edge of each node growing from it, as a smooth S curve ending in
 * a small arrow. Measured from the laid-out boxes, so it follows wrapping
 * names, folds and new branches.
 */
function measureLinks(tree: HTMLElement): { links: Link[]; width: number; height: number } {
  const box = tree.getBoundingClientRect();
  const outs = new Map<string, DOMRect>();
  for (const el of tree.querySelectorAll<HTMLElement>('[data-mind-out]')) {
    outs.set(el.dataset.mindOut!, el.getBoundingClientRect());
  }
  const links: Link[] = [];
  for (const el of tree.querySelectorAll<HTMLElement>('[data-mind-in]')) {
    const from = outs.get(el.dataset.mindIn!);
    if (!from) continue;
    const to = el.getBoundingClientRect();
    const x1 = from.right - box.left;
    const y1 = from.top + from.height / 2 - box.top;
    const x2 = to.left - box.left - 2;
    const y2 = to.top + to.height / 2 - box.top;
    const bend = Math.max(12, (x2 - x1) * 0.55);
    links.push({
      key: `${el.dataset.mindIn}>${el.dataset.mindKey}`,
      d: `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`,
      tip: `M${x2 - 6} ${y2 - 4} L${x2} ${y2} L${x2 - 6} ${y2 + 4}`,
      color: el.dataset.mindColor,
    });
  }
  return { links, width: box.width, height: box.height };
}

/**
 * The map as a tree, left to right: the idea in the middle on the left,
 * its branches to the right of it, theirs further right, each joined to
 * what it grows from by a curved arrow. Wide maps scroll sideways.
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
  const treeRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<{ links: Link[]; width: number; height: number }>({
    links: [],
    width: 0,
    height: 0,
  });

  // Re-measure after every render, and whenever the boxes change size
  // (fonts arriving, names wrapping).
  useLayoutEffect(() => {
    const el = treeRef.current;
    if (!el) return;
    const update = () => {
      const next = measureLinks(el);
      setDrawn((current) =>
        current.width === next.width &&
        current.height === next.height &&
        current.links.length === next.links.length &&
        current.links.every(
          (link, i) => link.d === next.links[i]!.d && link.color === next.links[i]!.color,
        )
          ? current
          : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  });

  const showChildren = tree.branches.length > 0 || addingTo === ROOT;
  const shared = { map, folded, addingTo, onToggleFold, onOpenAdd, onCloseAdd, onEdit };

  return (
    <div className={styles.treePanel}>
      <div ref={treeRef} className={styles.tree} role="group" aria-label={`${map.title} mind map`}>
        <svg className={styles.links} width={drawn.width} height={drawn.height} aria-hidden="true">
          {drawn.links.map((link) => (
            <g key={link.key} data-color={link.color} className={styles.link}>
              <path d={link.d} />
              <path d={link.tip} />
            </g>
          ))}
        </svg>
        <div className={styles.rootRow}>
          <div className={styles.centre} data-mind-out={ROOT}>
            <span aria-hidden="true">{map.icon}</span>
            <span className={styles.centreTitle}>{map.title}</span>
            <AddButton
              label={`Add a main branch to ${map.title}`}
              onClick={() => onOpenAdd(ROOT)}
            />
          </div>
          {showChildren && (
            <ul className={styles.children}>
              {tree.branches.map((branch) => (
                <Branch key={branch.node.id} branch={branch} parentId={ROOT} {...shared} />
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

type BranchProps = Omit<MindTreeProps, 'tree'> & {
  branch: MindTreeNode;
  parentId: AddTarget;
};

function Branch({ branch, parentId, ...shared }: BranchProps) {
  const { map, folded, addingTo, onToggleFold, onOpenAdd, onCloseAdd, onEdit } = shared;
  const { node, children, descendants, descendantsDone, color } = branch;
  const updateMindNode = useTrackerStore((state) => state.updateMindNode);
  const isFolded = folded.has(node.id) && children.length > 0;
  const adding = addingTo === node.id;
  const showChildren = !isFolded && (children.length > 0 || adding);

  return (
    <li className={styles.item} data-color={color}>
      <div
        className={styles.node}
        data-depth={Math.min(branch.depth, 3)}
        data-done={node.done || undefined}
        data-mind-in={parentId}
        data-mind-key={node.id}
        data-mind-color={color}
        data-mind-out={showChildren ? node.id : undefined}
      >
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
        <button type="button" className={styles.nodeTitle} onClick={() => onEdit(node.id)}>
          <span className={styles.titleText}>{node.title}</span>
          {node.note && <span className={styles.noteMark} aria-label="Has a note" />}
          {descendants > 0 && (
            <span className={`${styles.count} tabular`}>
              {descendantsDone}/{descendants}
            </span>
          )}
        </button>
        <AddButton label={`Add a branch to ${node.title}`} onClick={() => onOpenAdd(node.id)} />
        {children.length > 0 && (
          <button
            type="button"
            className={styles.fold}
            aria-expanded={!isFolded}
            aria-label={isFolded ? `Show what grows from ${node.title}` : `Fold ${node.title}`}
            title={isFolded ? 'Show branches' : 'Fold branches'}
            onClick={() => onToggleFold(node.id)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={isFolded ? 'M6 3.5L10.5 8 6 12.5' : 'M10 3.5L5.5 8l4.5 4.5'} />
            </svg>
          </button>
        )}
      </div>
      {showChildren && (
        <ul className={styles.children}>
          {children.map((child) => (
            <Branch key={child.node.id} branch={child} parentId={node.id} {...shared} />
          ))}
          {adding && (
            <li className={styles.item}>
              <AddField
                mapId={map.id}
                parentId={node.id}
                parentTitle={node.title}
                color={color}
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
  color,
  onClose,
}: {
  mapId: string;
  parentId: MindNodeId | null;
  parentTitle: string;
  color?: SkillColor;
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
    <form
      className={styles.addField}
      onSubmit={submit}
      data-mind-in={parentId ?? ROOT}
      data-mind-key="new"
      data-mind-color={color}
    >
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
