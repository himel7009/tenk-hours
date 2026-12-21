import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  MIND_NODE_TITLE_MAX,
  type MindMap,
  type MindNodeId,
  type MindTree as Tree,
  type MindTreeNode,
} from '../../domain/mindMaps';
import type { SkillColor } from '../../domain/types';
import { usePersistentState } from '../../components/usePersistentState';
import { useTrackerStore } from '../../store/trackerStore';
import styles from './mindMaps.module.css';
import { useDeleteBranch } from './useDeleteBranch';

/** How branch boxes are drawn, chosen per browser. */
const SHAPES = [
  { id: 'capsule', label: 'Capsules', icon: 'M5 4h6a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8z' },
  {
    id: 'leaf',
    label: 'Leaves',
    icon: 'M7 3.5h6.5v5A4.5 4.5 0 0 1 9 13H2.5V8A4.5 4.5 0 0 1 7 3.5z',
  },
  {
    id: 'box',
    label: 'Boxes',
    icon: 'M4 4h8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  },
] as const;
type Shape = (typeof SHAPES)[number]['id'];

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
 * names, folds and new branches. Screen positions are divided by the zoom,
 * since the SVG sits inside the scaled tree.
 */
function measureLinks(tree: HTMLElement, scale: number): Drawn {
  const box = tree.getBoundingClientRect();
  const at = (x: number, origin: number) => (x - origin) / scale;
  const outs = new Map<string, DOMRect>();
  for (const el of tree.querySelectorAll<HTMLElement>('[data-mind-out]')) {
    outs.set(el.dataset.mindOut!, el.getBoundingClientRect());
  }
  const links: Link[] = [];
  for (const el of tree.querySelectorAll<HTMLElement>('[data-mind-in]')) {
    const from = outs.get(el.dataset.mindIn!);
    if (!from) continue;
    const to = el.getBoundingClientRect();
    const x1 = at(from.right, box.left);
    const y1 = at(from.top + from.height / 2, box.top);
    const x2 = at(to.left, box.left) - 2;
    const y2 = at(to.top + to.height / 2, box.top);
    const bend = Math.max(12, (x2 - x1) * 0.55);
    links.push({
      key: `${el.dataset.mindIn}>${el.dataset.mindKey}`,
      d: `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`,
      tip: `M${x2 - 6} ${y2 - 4} L${x2} ${y2} L${x2 - 6} ${y2 + 4}`,
      color: el.dataset.mindColor,
    });
  }
  return { links, width: tree.offsetWidth, height: tree.offsetHeight };
}

interface Drawn {
  links: Link[];
  /** The tree's own size, before zooming. */
  width: number;
  height: number;
}

const sameDrawing = (a: Drawn, b: Drawn) =>
  a.width === b.width &&
  a.height === b.height &&
  a.links.length === b.links.length &&
  a.links.every((link, i) => link.d === b.links[i]!.d && link.color === b.links[i]!.color);

/** Zoom steps for the buttons. Fit picks its own scale in between. */
const ZOOMS = [0.35, 0.5, 0.65, 0.8, 1, 1.25, 1.5];
/** Below this, names get too small to read, so a huge map scrolls instead. */
const MIN_FIT = 0.6;
/** Full screen may go smaller, to show the whole shape of a big map. */
const MIN_FIT_FULL = 0.35;

/**
 * The map as a tree, left to right: the idea in the middle on the left,
 * its branches to the right of it, theirs further right, each joined to
 * what it grows from by a curved arrow. It starts zoomed to fit the panel,
 * can be zoomed, dragged around with the mouse or opened full screen, so a
 * map stays visible and editable however big it grows.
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
  const viewportRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Drawn>({ links: [], width: 0, height: 0 });
  const [view, setView] = useState({ width: 0, height: 0, padX: 0, padY: 0 });
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [full, setFull] = useState(false);

  // Fit makes the map as wide as the panel, never larger than life. In full
  // screen it fits the height too, to see a whole big map at once; on the
  // page it stops where names are still readable and the page scrolls.
  const fitScale = (() => {
    if (!drawn.width || !drawn.height || !view.width) return 1;
    let fit = (view.width - view.padX) / drawn.width;
    if (full) fit = Math.min(fit, (view.height - view.padY) / drawn.height);
    return Math.max(full ? MIN_FIT_FULL : MIN_FIT, Math.min(1, fit));
  })();
  const scale = zoom === 'fit' ? fitScale : zoom;

  // Re-measure after every render, and whenever the boxes or the panel
  // change size (fonts arriving, names wrapping, the window resizing).
  useLayoutEffect(() => {
    const el = treeRef.current;
    const viewport = viewportRef.current;
    if (!el || !viewport) return;
    const update = () => {
      const measured = measureLinks(el, scale);
      setDrawn((current) => (sameDrawing(current, measured) ? current : measured));
      const style = getComputedStyle(viewport);
      const next = {
        width: viewport.clientWidth,
        height: viewport.clientHeight,
        padX: parseFloat(style.paddingLeft) + parseFloat(style.paddingRight),
        padY: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
      };
      setView((current) =>
        current.width === next.width &&
        current.height === next.height &&
        current.padX === next.padX &&
        current.padY === next.padY
          ? current
          : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(viewport);
    return () => observer.disconnect();
  });

  // Full screen: Escape leaves it (unless a dialog is open on top), and the
  // page behind stops scrolling.
  useEffect(() => {
    if (!full) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [full]);

  const step = (direction: 1 | -1) => {
    const next =
      direction === 1
        ? ZOOMS.find((z) => z > scale + 0.01)
        : [...ZOOMS].reverse().find((z) => z < scale - 0.01);
    if (next !== undefined) setZoom(next);
  };

  // Drag the empty space with the mouse to move around a big map. Touch
  // screens already scroll the panel with a finger.
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !viewport) return;
    if ((event.target as HTMLElement).closest('button, input, a, form')) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
    };
    viewport.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (!drag.current || !viewport) return;
    viewport.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
    viewport.scrollTop = drag.current.top - (event.clientY - drag.current.y);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const [storedShape, setShape] = usePersistentState<string>('tenk.mindShape', 'capsule');
  const shape: Shape = SHAPES.some((s) => s.id === storedShape)
    ? (storedShape as Shape)
    : 'capsule';

  const showChildren = tree.branches.length > 0 || addingTo === ROOT;
  const shared = { map, folded, addingTo, onToggleFold, onOpenAdd, onCloseAdd, onEdit };

  return (
    <div className={styles.treePanel} data-full={full || undefined} data-shape={shape}>
      <div className={styles.toolbar} role="toolbar" aria-label="Map view">
        {full && <span className={styles.toolbarTitle}>{map.title}</span>}
        <div className={styles.shapes} role="group" aria-label="Shape">
          {SHAPES.map((option) => (
            <button
              key={option.id}
              type="button"
              className={styles.tool}
              aria-pressed={shape === option.id}
              aria-label={option.label}
              title={option.label}
              onClick={() => setShape(option.id)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d={option.icon} />
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.tool}
          onClick={() => step(-1)}
          disabled={scale <= ZOOMS[0]! + 0.01}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
        </button>
        <button
          type="button"
          className={`${styles.tool} ${styles.zoomLevel} tabular`}
          onClick={() => setZoom(1)}
          title="Actual size"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          className={styles.tool}
          onClick={() => step(1)}
          disabled={scale >= ZOOMS[ZOOMS.length - 1]! - 0.01}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.tool}
          aria-pressed={zoom === 'fit'}
          onClick={() => setZoom('fit')}
        >
          Fit
        </button>
        <button type="button" className={styles.tool} onClick={() => setFull(!full)}>
          {full ? 'Close full screen' : 'Full screen'}
        </button>
      </div>
      <div
        ref={viewportRef}
        className={styles.viewport}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className={styles.sizer}
          style={{ width: drawn.width * scale, height: drawn.height * scale }}
        >
          <div
            ref={treeRef}
            className={styles.tree}
            style={{ transform: `scale(${scale})` }}
            role="group"
            aria-label={`${map.title} mind map`}
          >
            <svg
              className={styles.links}
              width={drawn.width}
              height={drawn.height}
              aria-hidden="true"
            >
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
  const deleteBranch = useDeleteBranch();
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
        <button
          type="button"
          className={styles.remove}
          aria-label={
            descendants === 0
              ? `Delete ${node.title}`
              : `Delete ${node.title} and the ${descendants} under it`
          }
          title="Delete branch"
          onClick={() => deleteBranch(node.id)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.6 8.5h4.8l.6-8.5" />
          </svg>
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
