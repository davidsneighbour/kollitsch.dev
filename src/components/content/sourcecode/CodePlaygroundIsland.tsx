/**
 * Interactive shell of the code playground.
 *
 * Server-rendered and hydrated with `client:visible`. It owns the example's
 * files and control state, renders the sandboxed preview and the controls,
 * and loads the Sandpack editor (`PlaygroundEditor.tsx`) only after the reader
 * asks for it.
 */

import { Button } from '@components/shared/elements/button.tsx';
import exoFontFile from '@fontsource-variable/exo-2/files/exo-2-latin-wght-normal.woff2?url';
import {
  applyControlChange,
  buildPreviewDocument,
  DEFAULT_PREVIEW_THEME,
  decodeSettings,
  encodeSettings,
  HOST_MESSAGE_SOURCE,
  locatePreviewLine,
  type PlaygroundDescriptor,
  type PlaygroundState,
  type PlaygroundValue,
  type PreviewTheme,
  parseStateText,
  readHashParams,
  readPreviewMessage,
  serialiseState,
  updateHash,
} from '@utils/code-playground.pure.ts';
import { cn } from '@utils/shadcn-utils';
import {
  type ComponentType,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { PlaygroundControls } from './PlaygroundControls.tsx';
import type { PlaygroundEditorProps } from './PlaygroundEditor.tsx';

export interface CodePlaygroundIslandProps {
  descriptor: PlaygroundDescriptor;
  desktopSource?: boolean;
  /** Static source fallback rendered by Astro; hidden while editing. */
  children?: ReactNode;
}

type ViewMode = 'split' | 'code' | 'preview';

interface PlaygroundModel {
  files: Record<string, string>;
  /** Last state that passed validation; drives controls and the preview. */
  validState: PlaygroundState;
  validStateText: string;
  stateError: string | null;
  /**
   * Increases on every change that starts outside the editor (controls and
   * resets). The editor copies host files into Sandpack only when it changes,
   * so its own edits are never echoed back while the reader types.
   */
  externalRevision: number;
  /** Increases when a reset must also restart the demo. */
  restarts: number;
}

type PlaygroundAction =
  | { type: 'file'; path: string; code: string }
  | { type: 'control'; id: string; value: PlaygroundValue }
  | { type: 'reset-file'; path: string }
  | { type: 'reset-all' }
  | { type: 'restore'; files: Record<string, string> }
  | { type: 'apply-state'; state: PlaygroundState };

const VIEW_MODES: ReadonlyArray<{ mode: ViewMode; label: string }> = [
  { label: 'Split', mode: 'split' },
  { label: 'Code', mode: 'code' },
  { label: 'Preview', mode: 'preview' },
];

const SPLIT_MIN = 25;
const SPLIT_MAX = 75;
const SPLIT_DEFAULT = 50;
const PREVIEW_DEBOUNCE_MS = 200;
const URL_DEBOUNCE_MS = 400;
/** The page counts as still after this many frames without movement. */
const SETTLED_FRAMES = 8;
const SETTLE_TIMEOUT_MS = 3000;
/** Preview height before it is measured, for examples without an estimate. */
const DEFAULT_PREVIEW_HEIGHT = 576;

/** Space above a revealed control, enough for its label. */
const REVEAL_MARGIN = 32;

/** A preview may stay in view on a phone up to this share of the window. */
const STICKY_SHARE = 0.6;

/**
 * Code edits of one example, kept for the browser session. `loaded` is false
 * from the moment edited code starts until the preview has loaded, so code
 * that locks the page is not started again after a reload.
 */
interface SavedEdits {
  authored: Record<string, string>;
  files: Record<string, string>;
  loaded: boolean;
}

const editsKey = (instanceId: string): string =>
  `kdev-playground:${instanceId}`;

function readEdits(instanceId: string): SavedEdits | null {
  try {
    return JSON.parse(sessionStorage.getItem(editsKey(instanceId)) ?? 'null');
  } catch {
    return null;
  }
}

function writeEdits(instanceId: string, edits: SavedEdits | null): void {
  try {
    if (edits) {
      sessionStorage.setItem(editsKey(instanceId), JSON.stringify(edits));
    } else {
      sessionStorage.removeItem(editsKey(instanceId));
    }
  } catch {
    // Without storage, edits last until the page is left.
  }
}

/** Toolbar buttons are 32px high, and 44px on touch screens. */
const TOUCH_TARGET = 'pointer-coarse:h-11';

function currentTheme(): PreviewTheme {
  return document.documentElement.dataset['theme'] === 'light'
    ? 'light'
    : 'dark';
}

let fontUrl: Promise<string | null> | undefined;

/**
 * The site's body font as a `data:` URL, because the preview has no network
 * access. The page already uses the same file, so it comes from the cache.
 * `null` when it cannot be loaded; the preview then uses the system font.
 */
function loadPreviewFont(): Promise<string | null> {
  fontUrl ??= (async () => {
    try {
      const response = await fetch(exoFontFile);
      if (!response.ok) return null;
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return `data:font/woff2;base64,${btoa(binary)}`;
    } catch {
      return null;
    }
  })();
  return fontUrl;
}

/**
 * Calls `done` when the element has stopped moving in the viewport, or after
 * a time limit. Returns a function that cancels the wait. `scrollend` does not
 * fire when no scrolling is needed, so this compares positions instead.
 */
function afterScroll(element: Element, done: () => void): () => void {
  const start = performance.now();
  let top = element.getBoundingClientRect().top;
  let still = 0;
  let frame = requestAnimationFrame(function check(now) {
    const next = element.getBoundingClientRect().top;
    still = Math.abs(next - top) < 1 ? still + 1 : 0;
    top = next;
    if (still >= SETTLED_FRAMES || now - start > SETTLE_TIMEOUT_MS) {
      done();
    } else {
      frame = requestAnimationFrame(check);
    }
  });
  return () => cancelAnimationFrame(frame);
}

/** Identifies the current history entry; it stays the same after Back. */
const historyKey = (): string | undefined =>
  window.navigation?.currentEntry?.key;

function initialModel(descriptor: PlaygroundDescriptor): PlaygroundModel {
  const files = Object.fromEntries(
    descriptor.files.map((file) => [file.path, file.code]),
  );
  const stateText = files[descriptor.stateFile] ?? '{}';
  const parsed = parseStateText(descriptor.controls, stateText);
  return {
    externalRevision: 0,
    files,
    restarts: 0,
    stateError: parsed.ok ? null : parsed.error,
    validState: parsed.ok ? parsed.value : {},
    validStateText: stateText,
  };
}

function createReducer(descriptor: PlaygroundDescriptor) {
  const authored = initialModel(descriptor);

  const withFile = (
    model: PlaygroundModel,
    path: string,
    code: string,
  ): PlaygroundModel => {
    if (model.files[path] === code) return model;
    const files = { ...model.files, [path]: code };
    if (path !== descriptor.stateFile) return { ...model, files };
    const parsed = parseStateText(descriptor.controls, code);
    return parsed.ok
      ? {
          ...model,
          files,
          stateError: null,
          validState: parsed.value,
          validStateText: code,
        }
      : { ...model, files, stateError: parsed.error };
  };

  const external = (model: PlaygroundModel): PlaygroundModel => ({
    ...model,
    externalRevision: model.externalRevision + 1,
  });

  return (
    model: PlaygroundModel,
    action: PlaygroundAction,
  ): PlaygroundModel => {
    switch (action.type) {
      case 'file':
        return withFile(model, action.path, action.code);
      case 'control': {
        if (model.stateError) return model;
        const next = applyControlChange(
          descriptor.controls,
          model.validState,
          action.id,
          action.value,
        );
        if (!next.ok) return model;
        return external(
          withFile(model, descriptor.stateFile, serialiseState(next.value)),
        );
      }
      case 'reset-file':
        return external(
          withFile(model, action.path, authored.files[action.path] ?? ''),
        );
      case 'reset-all':
        return {
          ...authored,
          externalRevision: model.externalRevision + 1,
          restarts: model.restarts + 1,
        };
      case 'restore':
        return external({
          ...model,
          files: { ...model.files, ...action.files },
        });
      case 'apply-state':
        if (model.stateError) return model;
        return external(
          withFile(model, descriptor.stateFile, serialiseState(action.state)),
        );
    }
  };
}

function useLatest<T>(value: T): { readonly current: T } {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

interface RuntimeStatus {
  kind: 'loading' | 'ready' | 'error';
  errors: string[];
  missing: string[];
}

export default function CodePlaygroundIsland({
  descriptor,
  desktopSource = false,
  children,
}: CodePlaygroundIslandProps): ReactElement {
  const reducer = useMemo(() => createReducer(descriptor), [descriptor]);
  const [model, dispatch] = useReducer(reducer, descriptor, initialModel);
  const [hydrated, setHydrated] = useState(false);
  const [parentOrigin, setParentOrigin] = useState<string | null>(null);
  const [preview, setPreview] = useState(() => ({
    files: model.files,
    font: null as string | null,
    restarts: 0,
    revision: 0,
    theme: DEFAULT_PREVIEW_THEME,
  }));
  /** False after the demo ignored changed settings; then it is rebuilt. */
  const [live, setLive] = useState(true);
  const [font, setFont] = useState<string | null>(null);
  const [themed, setThemed] = useState(false);
  const [runtime, setRuntime] = useState<RuntimeStatus>({
    errors: [],
    kind: 'loading',
    missing: [],
  });
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [editor, setEditor] =
    useState<ComponentType<PlaygroundEditorProps> | null>(null);
  const [editorState, setEditorState] = useState<
    'closed' | 'loading' | 'ready' | 'failed'
  >('closed');
  const [view, setView] = useState<ViewMode>('split');
  const [split, setSplit] = useState(SPLIT_DEFAULT);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copyResult, setCopyResult] = useState<'copied' | 'failed' | null>(
    null,
  );
  const defaults = useMemo(
    () => initialModel(descriptor).validState,
    [descriptor],
  );

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sentStateRef = useRef('');
  const panesRef = useRef<HTMLDivElement>(null);
  const codePaneRef = useRef<HTMLDivElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const discardButtonRef = useRef<HTMLButtonElement>(null);
  const visibleRef = useRef(true);
  const revisionRef = useLatest(preview.revision);
  const filesRef = useLatest(model.files);
  const validStateRef = useLatest(model.validState);

  const idPrefix = descriptor.anchorId;
  const codePaneId = `${idPrefix}-code`;
  const statusId = `${idPrefix}-status`;
  const editorActive = editorState !== 'closed';

  const changedSource = useMemo(
    () =>
      descriptor.files.filter(
        (file) =>
          file.path !== descriptor.stateFile &&
          model.files[file.path] !== file.code,
      ),
    [descriptor, model.files],
  );
  const settingsChanged =
    model.files[descriptor.stateFile] !==
    descriptor.files.find((file) => file.path === descriptor.stateFile)?.code;

  // The bridge needs the host origin, which is only known in the browser.
  // Settings in the URL hash are applied after hydration, so the
  // server-rendered markup and the first client render stay identical, and
  // again when the reader follows a settings link on the same page. Astro's
  // client router fires `popstate` for such links, but no `hashchange`. The
  // hash updates below use `replaceState`, which fires neither.
  //
  // The settings of every history entry are kept when the reader leaves it, so
  // that Back returns to the settings from before the link. An entry without
  // kept settings and without settings in its hash, such as a link to a
  // heading, changes nothing.
  useEffect(() => {
    setHydrated(true);
    setParentOrigin(window.location.origin);
    let cancelWait: (() => void) | undefined;
    let entry = historyKey();
    let waiting = false;
    const kept = new Map<string, PlaygroundState>();
    const applyHash = (wait: boolean): void => {
      cancelWait?.();
      // Settings that still wait for the scroll are not on the page yet.
      if (wait && entry && !waiting) kept.set(entry, validStateRef.current);
      waiting = false;
      entry = historyKey();
      const earlier = entry ? kept.get(entry) : undefined;
      const params = readHashParams(window.location.hash);
      const state =
        earlier ??
        (params &&
          decodeSettings(
            descriptor.exampleId,
            descriptor.controls,
            defaults,
            params,
          ));
      if (!state) return;
      const apply = (): void => {
        waiting = false;
        dispatch({ state, type: 'apply-state' });
        setAnnouncement(
          earlier
            ? `The earlier settings of ${descriptor.title} are back.`
            : `Settings from the link were applied to ${descriptor.title}.`,
        );
      };
      // `CodePlayground.astro` scrolls to the playground. Change the settings
      // when it has arrived, so that the reader sees the change.
      if (wait && stageRef.current) {
        waiting = true;
        cancelWait = afterScroll(stageRef.current, apply);
      } else {
        apply();
      }
    };
    const onPopState = (): void => applyHash(true);
    applyHash(false);
    const saved = readEdits(descriptor.instanceId);
    if (saved) {
      const current = new Map(descriptor.files.map((f) => [f.path, f.code]));
      const usable =
        saved.loaded &&
        Object.entries(saved.authored).every(
          ([path, code]) => current.get(path) === code,
        );
      if (usable) {
        dispatch({ files: saved.files, type: 'restore' });
        setAnnouncement(`Your code edits in ${descriptor.title} are back.`);
      } else {
        writeEdits(descriptor.instanceId, null);
      }
    }
    window.addEventListener('popstate', onPopState);
    return () => {
      cancelWait?.();
      window.removeEventListener('popstate', onPopState);
    };
  }, [descriptor, defaults, validStateRef]);

  // Record non-default settings in the URL hash. Debounced, because browsers
  // limit how often history entries may be replaced.
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      const hash = updateHash(
        window.location.hash,
        descriptor.exampleId,
        encodeSettings(
          descriptor.exampleId,
          descriptor.controls,
          defaults,
          model.validState,
        ),
      );
      if (hash === window.location.hash) return;
      const url = `${window.location.pathname}${window.location.search}${hash}`;
      window.history.replaceState(window.history.state, '', url);
    }, URL_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [hydrated, model.validState, defaults, descriptor]);

  const codeEdited = changedSource.length > 0;
  const copyLink = useCallback(async () => {
    const { origin, pathname, search, hash } = window.location;
    // The address bar follows with a delay, so read the settings themselves.
    const settings = updateHash(
      hash,
      descriptor.exampleId,
      encodeSettings(
        descriptor.exampleId,
        descriptor.controls,
        defaults,
        model.validState,
      ),
    );
    try {
      await navigator.clipboard.writeText(
        `${origin}${pathname}${search}${settings || `#${descriptor.anchorId}`}`,
      );
      setAnnouncement(
        codeEdited
          ? 'Link copied. It includes the settings, but not your code edits.'
          : 'Link copied. It includes the settings you changed.',
      );
      setCopyResult('copied');
    } catch {
      setAnnouncement('Could not copy the link. Copy it from the address bar.');
      setCopyResult('failed');
    }
  }, [descriptor, defaults, model.validState, codeEdited]);
  useEffect(() => {
    if (!copyResult) return;
    const timer = window.setTimeout(
      () => setCopyResult(null),
      copyResult === 'copied' ? 2000 : 6000,
    );
    return () => window.clearTimeout(timer);
  }, [copyResult]);

  useEffect(() => {
    let active = true;
    void loadPreviewFont().then((value) => {
      if (active) setFont(value);
    });
    return () => {
      active = false;
    };
  }, []);
  const fontRef = useLatest(font);

  const postToPreview = useCallback(
    (
      detail:
        | { kind: 'visibility'; visible: boolean }
        | { kind: 'theme'; theme: PreviewTheme }
        | { kind: 'font'; url: string }
        | { kind: 'settings'; state: PlaygroundState },
    ) => {
      iframeRef.current?.contentWindow?.postMessage(
        {
          ...detail,
          instance: descriptor.instanceId,
          source: HOST_MESSAGE_SOURCE,
        },
        '*',
      );
    },
    [descriptor.instanceId],
  );

  // Settings go to the running demo as a message. Everything else, and demos
  // that ignore the message, rebuild the preview after edits settle. The first
  // run after hydration enables the bridge immediately.
  const ready = runtime.kind === 'ready';
  useEffect(() => {
    if (!parentOrigin) return;
    const files = {
      ...model.files,
      [descriptor.stateFile]: model.validStateText,
    };
    const sameSource =
      preview.revision > 0 &&
      preview.restarts === model.restarts &&
      Object.keys(files).every(
        (path) =>
          path === descriptor.stateFile || files[path] === preview.files[path],
      );
    if (sameSource) {
      if (sentStateRef.current === model.validStateText) return;
      if (runtime.kind === 'loading') return;
      if (live && ready) {
        sentStateRef.current = model.validStateText;
        postToPreview({ kind: 'settings', state: model.validState });
        return;
      }
    }
    const timer = window.setTimeout(
      () => {
        sentStateRef.current = model.validStateText;
        if (!sameSource) setLive(true);
        setRuntime({ errors: [], kind: 'loading', missing: [] });
        setPreview((current) => ({
          files,
          font: fontRef.current,
          restarts: model.restarts,
          revision: current.revision + 1,
          theme: currentTheme(),
        }));
      },
      preview.revision === 0 ? 0 : PREVIEW_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [
    model.files,
    model.validState,
    model.validStateText,
    model.restarts,
    parentOrigin,
    preview,
    runtime.kind,
    ready,
    live,
    fontRef,
    postToPreview,
    descriptor.stateFile,
  ]);

  // Keep code edits for the session, and note when the edited preview loaded.
  useEffect(() => {
    if (!hydrated || preview.revision === 0) return;
    writeEdits(
      descriptor.instanceId,
      changedSource.length === 0
        ? null
        : {
            authored: Object.fromEntries(
              changedSource.map((file) => [file.path, file.code]),
            ),
            files: Object.fromEntries(
              changedSource.map((file) => [
                file.path,
                model.files[file.path] ?? '',
              ]),
            ),
            loaded: runtime.kind !== 'loading',
          },
    );
  }, [
    hydrated,
    preview.revision,
    runtime.kind,
    changedSource,
    model.files,
    descriptor.instanceId,
  ]);

  const srcDoc = useMemo(
    () =>
      buildPreviewDocument({
        entry: descriptor.entry,
        files: preview.files,
        fontUrl: preview.font,
        hooks: descriptor.hooks,
        instanceId: descriptor.instanceId,
        parentOrigin: preview.revision === 0 ? null : parentOrigin,
        revision: preview.revision,
        theme: preview.theme,
      }),
    [descriptor, preview, parentOrigin],
  );

  const srcDocRef = useLatest(srcDoc);

  // A font that arrived after the preview was built.
  const builtWithFont = preview.font !== null;
  const postLateFont = useCallback(() => {
    if (font && !builtWithFont) postToPreview({ kind: 'font', url: font });
  }, [font, builtWithFont, postToPreview]);
  const postLateFontRef = useLatest(postLateFont);
  useEffect(() => postLateFont(), [postLateFont]);

  // Follow the site's theme switch with a message: a rebuild would reset what
  // the reader did in the demo.
  useEffect(() => {
    const onThemeChange = (): void =>
      postToPreview({ kind: 'theme', theme: currentTheme() });
    document.addEventListener('theme-changed', onThemeChange);
    return () => document.removeEventListener('theme-changed', onThemeChange);
  }, [postToPreview]);

  // Messages from the preview: same iframe window, opaque origin, schema,
  // instance, and current revision only.
  useEffect(() => {
    const onMessage = (event: MessageEvent): void => {
      const frame = iframeRef.current?.contentWindow;
      if (!frame || event.source !== frame || event.origin !== 'null') return;
      const message = readPreviewMessage(
        event.data,
        descriptor.instanceId,
        revisionRef.current,
      );
      if (!message) return;
      if (message.kind === 'height') {
        setPreviewHeight(message.height);
      } else if (message.kind === 'unhandled') {
        sentStateRef.current = '';
        setLive(false);
      } else if (message.kind === 'error') {
        const place = message.file
          ? { file: message.file, line: message.line }
          : message.line
            ? locatePreviewLine(srcDocRef.current, message.line)
            : null;
        const text = place
          ? `${place.file.slice(1)}${place.line ? `, line ${place.line}` : ''}: ${message.message}`
          : message.message;
        setRuntime((current) => ({
          errors: [...current.errors, text].slice(-5),
          kind: 'error',
          missing: current.missing,
        }));
      } else {
        // The theme may have changed while this revision was loading.
        postToPreview({ kind: 'theme', theme: currentTheme() });
        postToPreview({ kind: 'visibility', visible: visibleRef.current });
        postLateFontRef.current();
        setRuntime((current) => ({
          errors: current.kind === 'error' ? current.errors : [],
          kind: current.kind === 'error' ? 'error' : 'ready',
          missing: message.missing,
        }));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    descriptor.instanceId,
    postToPreview,
    postLateFontRef,
    revisionRef,
    srcDocRef,
  ]);

  // Pause preview animations while the preview is scrolled out of view.
  useEffect(() => {
    const frame = iframeRef.current;
    if (!frame || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      visibleRef.current = entry?.isIntersecting ?? true;
      postToPreview({ kind: 'visibility', visible: visibleRef.current });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [postToPreview]);

  // Announce meaningful status changes only, never every rebuild.
  const runtimeSummary =
    runtime.kind === 'error'
      ? `Preview error: ${runtime.errors[runtime.errors.length - 1] ?? 'unknown error'}`
      : runtime.missing.length > 0
        ? `The preview has no element matching ${runtime.missing.join(', ')}, so some controls may have no effect.`
        : '';
  useEffect(() => {
    if (runtimeSummary) setAnnouncement(runtimeSummary);
  }, [runtimeSummary]);
  useEffect(() => {
    if (model.stateError) {
      setAnnouncement(
        `${descriptor.stateFile.slice(1)} has an error. Controls are paused.`,
      );
    }
  }, [model.stateError, descriptor.stateFile]);

  const loadEditor = useCallback(async () => {
    setEditorState('loading');
    setAnnouncement('Loading the editor.');
    try {
      const module = await import('./PlaygroundEditor.tsx');
      setEditor(() => module.default);
      setEditorState('ready');
      setAnnouncement('Editor ready.');
    } catch {
      setEditorState('failed');
      setAnnouncement('The editor could not be loaded.');
    }
  }, []);

  const closeEditor = (): void => {
    setEditorState('closed');
    setAnnouncement('Editor closed. Your edits are kept.');
    requestAnimationFrame(() =>
      toolbarRef.current?.querySelector<HTMLButtonElement>('button')?.focus(),
    );
  };

  const cancelReset = (): void => {
    setConfirmReset(false);
    requestAnimationFrame(() => resetButtonRef.current?.focus());
  };

  // Move focus into the editor region once it has loaded.
  useEffect(() => {
    if (editorState === 'ready') codePaneRef.current?.focus();
  }, [editorState]);

  useEffect(() => {
    if (confirmReset) discardButtonRef.current?.focus();
  }, [confirmReset]);

  const changes = [
    ...changedSource.map((file) => file.path.slice(1)),
    ...(settingsChanged ? ['settings'] : []),
  ];

  const onFileChange = useCallback(
    (path: string, code: string) => dispatch({ code, path, type: 'file' }),
    [],
  );
  const onResetFile = useCallback(
    (path: string) => dispatch({ path, type: 'reset-file' }),
    [],
  );

  // Divider: pointer dragging and keyboard resizing between the panes.
  const setSplitFromPointer = (clientX: number): void => {
    const rect = panesRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.round(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, percent))));
  };
  const onDividerPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onDividerPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      setSplitFromPointer(event.clientX);
    }
  };
  const onDividerKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = event.shiftKey ? 10 : 5;
    const keys: Record<string, number> = {
      ArrowLeft: split - step,
      ArrowRight: split + step,
      End: SPLIT_MAX,
      Enter: SPLIT_DEFAULT,
      Home: SPLIT_MIN,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSplit(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, next)));
  };

  const Editor = editor;
  const showCode = editorActive && view !== 'preview';
  const showPreview = !editorActive || view !== 'code';
  const showDivider = editorActive && view === 'split';
  const showDesktopSource = desktopSource && !editorActive;

  // On a phone, keep a low preview in view while the controls scroll.
  const [fitsWindow, setFitsWindow] = useState(false);
  useEffect(() => {
    if (previewHeight === null) return;
    const needed = Math.ceil(previewHeight / STICKY_SHARE);
    const query = window.matchMedia(`(min-height: ${needed}px)`);
    const update = (): void => setFitsWindow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [previewHeight]);
  const stickyPreview =
    fitsWindow &&
    !editorActive &&
    !desktopSource &&
    descriptor.controls.length > 0;

  // The browser scrolls a focused control into the window, but not out from
  // under the sticky preview when that is pushed up by the end of the stage.
  const cancelRevealRef = useRef<() => void>(undefined);
  useEffect(() => () => cancelRevealRef.current?.(), []);
  const revealControl = (event: FocusEvent<HTMLFieldSetElement>): void => {
    cancelRevealRef.current?.();
    const control = event.target;
    const panes = panesRef.current;
    if (!panes || getComputedStyle(panes).position !== 'sticky') return;
    cancelRevealRef.current = afterScroll(control, () => {
      const top = Number.parseFloat(getComputedStyle(panes).top) || 0;
      const clear = top + panes.offsetHeight + REVEAL_MARGIN;
      const hidden = clear - control.getBoundingClientRect().top;
      if (document.activeElement === control && hidden > 0) {
        window.scrollBy({ behavior: 'instant', top: -hidden });
      }
    });
  };

  const estimate = descriptor.previewHeight;
  // The preview pane uses `border-box`: add its top and bottom border.
  const paneHeight = (height: number): string => `${height + 2}px`;
  const paneStyle = {
    '--preview-narrow': paneHeight(
      previewHeight ?? estimate?.narrow ?? DEFAULT_PREVIEW_HEIGHT,
    ),
    '--preview-wide': paneHeight(
      previewHeight ?? estimate?.wide ?? DEFAULT_PREVIEW_HEIGHT,
    ),
    ...(showDivider && {
      '--code-pane': `${split}fr`,
      '--preview-pane': `${100 - split}fr`,
    }),
  } as CSSProperties;

  const statusText =
    copyResult === 'failed'
      ? 'Could not copy. Use the address bar.'
      : copyResult === 'copied' && codeEdited
        ? 'Link copied without code edits'
        : model.stateError !== null
          ? 'State file has an error'
          : runtime.kind === 'error'
            ? 'Preview error'
            : changes.length > 0
              ? `Changed: ${changes.join(', ')}`
              : 'No changes';
  const failed =
    !copyResult && (model.stateError !== null || runtime.kind === 'error');

  return (
    <div
      className="grid gap-4"
      data-code-edited={codeEdited || undefined}
      data-playground-instance={descriptor.instanceId}
    >
      <div ref={toolbarRef} className="flex flex-wrap items-center gap-2">
        {editorActive ? (
          <>
            <fieldset className="inline-flex rounded-md border border-input p-0.5 pointer-coarse:p-0">
              <legend className="sr-only">Layout</legend>
              {VIEW_MODES.map(({ label, mode }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={view === mode}
                  className={cn(
                    'h-7 pointer-coarse:h-11 rounded-sm px-2.5 text-sm outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none',
                    view === mode
                      ? 'bg-primary-700 text-white dark:bg-primary-500 dark:text-gray-950'
                      : 'text-foreground hover:bg-black/5 dark:hover:bg-white/5',
                  )}
                  onClick={() => setView(mode)}
                >
                  {label}
                </button>
              ))}
            </fieldset>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={TOUCH_TARGET}
              onClick={closeEditor}
            >
              Close editor
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            className={TOUCH_TARGET}
            disabled={!hydrated}
            onClick={loadEditor}
          >
            Edit code
          </Button>
        )}

        {confirmReset ? (
          <span
            className="inline-flex flex-wrap items-center gap-2 text-sm"
            onKeyDown={(event) => {
              if (event.key === 'Escape') cancelReset();
            }}
          >
            <span>
              {codeEdited
                ? 'Discard all code edits and settings?'
                : 'Reset all settings?'}
            </span>
            <Button
              ref={discardButtonRef}
              type="button"
              size="sm"
              className={TOUCH_TARGET}
              variant="destructive"
              onClick={() => {
                dispatch({ type: 'reset-all' });
                setConfirmReset(false);
                setAnnouncement('All files and controls were reset.');
                // "Reset all" is disabled now, so focus the first toolbar button.
                requestAnimationFrame(() =>
                  toolbarRef.current
                    ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
                    ?.focus(),
                );
              }}
            >
              {codeEdited ? 'Discard edits' : 'Reset settings'}
            </Button>
            <Button
              type="button"
              size="sm"
              className={TOUCH_TARGET}
              variant="outline"
              onClick={cancelReset}
            >
              Cancel
            </Button>
          </span>
        ) : (
          <Button
            ref={resetButtonRef}
            type="button"
            size="sm"
            className={TOUCH_TARGET}
            variant="outline"
            disabled={!hydrated || changes.length === 0}
            onClick={() => setConfirmReset(true)}
          >
            Reset all
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          className={TOUCH_TARGET}
          variant="outline"
          disabled={!hydrated}
          onClick={copyLink}
        >
          {copyResult === 'copied' ? 'Link copied' : 'Copy link'}
        </Button>

        {failed ? (
          <button
            type="button"
            className="ml-auto rounded-md text-sm text-red-700 underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring pointer-coarse:min-h-11 dark:text-red-400"
            onClick={() => errorRef.current?.focus()}
          >
            {statusText}: show message
          </button>
        ) : (
          <p className="ml-auto text-sm text-gray-600 dark:text-gray-400">
            {statusText}
          </p>
        )}
      </div>

      {desktopSource && !editorActive && codeEdited ? (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          The source shows the original files. Your edits are in "Edit code".
        </p>
      ) : null}

      <div
        ref={stageRef}
        data-playground-stage
        className="grid min-w-0 gap-4"
        style={paneStyle}
      >
        <div
          ref={panesRef}
          className={cn(
            'grid min-w-0 gap-4',
            showDivider &&
              'md:grid-cols-[minmax(0,var(--code-pane))_auto_minmax(0,var(--preview-pane))] md:gap-0',
            showDesktopSource && 'lg:grid-cols-2',
            stickyPreview &&
              'max-md:sticky max-md:top-16 max-md:z-10 max-md:bg-card',
          )}
        >
          {showDesktopSource ? (
            <section
              aria-label="Source files"
              className="order-last h-96 min-w-0 lg:order-none lg:h-[max(28rem,var(--preview-wide))]"
            >
              {children}
            </section>
          ) : null}

          {editorActive ? (
            <section
              ref={codePaneRef}
              id={codePaneId}
              tabIndex={-1}
              hidden={!showCode}
              aria-label={`${descriptor.title} source`}
              className={cn(
                'h-96 min-w-0 overflow-hidden rounded-md border border-border outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
                showDivider && 'md:h-[max(28rem,var(--preview-wide))]',
              )}
            >
              {editorState === 'loading' ? (
                <p className="p-4 text-sm">Loading the editor...</p>
              ) : null}
              {editorState === 'failed' ? (
                <div className="grid gap-2 p-4 text-sm">
                  <p>
                    The editor could not be loaded.
                    {!desktopSource &&
                      ' The source files below the preview are still available.'}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={cn(TOUCH_TARGET, 'w-fit')}
                    onClick={loadEditor}
                  >
                    Try again
                  </Button>
                </div>
              ) : null}
              {Editor ? (
                <Editor
                  idPrefix={idPrefix}
                  filesRef={filesRef}
                  externalRevision={model.externalRevision}
                  meta={descriptor.files}
                  activeFile={descriptor.activeFile}
                  onFileChange={onFileChange}
                  onResetFile={onResetFile}
                  onAnnounce={setAnnouncement}
                />
              ) : null}
            </section>
          ) : null}

          {showDivider ? (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label="Resize source and preview"
              aria-controls={codePaneId}
              aria-valuemin={SPLIT_MIN}
              aria-valuemax={SPLIT_MAX}
              aria-valuenow={split}
              aria-valuetext={`Source ${split}%, preview ${100 - split}%`}
              title="Drag, or use the arrow keys. Home and End jump to the limits, Enter or a double-click resets."
              className="group hidden w-4 cursor-col-resize touch-none items-center justify-center outline-none md:flex"
              onPointerDown={onDividerPointerDown}
              onPointerMove={onDividerPointerMove}
              onDoubleClick={() => setSplit(SPLIT_DEFAULT)}
              onKeyDown={onDividerKeyDown}
            >
              <span className="h-12 w-1 rounded-full bg-gray-500 transition-colors duration-150 group-hover:bg-primary-700 group-focus-visible:bg-primary-700 group-focus-visible:ring-[3px] group-focus-visible:ring-ring motion-reduce:transition-none dark:bg-gray-500 dark:group-hover:bg-primary-500 dark:group-focus-visible:bg-primary-500" />
            </div>
          ) : null}

          <div
            hidden={!showPreview}
            className="grid min-w-0 content-start gap-2"
          >
            <div className="h-[var(--preview-narrow)] overflow-hidden rounded-md border border-border bg-background md:h-[var(--preview-wide)]">
              <iframe
                ref={iframeRef}
                title={`${descriptor.title} preview`}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                srcDoc={srcDoc}
                // The static preview uses the default (dark) theme. In the light
                // theme, hide it until the first themed preview has loaded.
                className={cn(
                  'block size-full',
                  !themed && 'in-data-[theme=light]:invisible',
                )}
                onLoad={() => {
                  if (revisionRef.current > 0) setThemed(true);
                }}
              />
            </div>
            {runtime.kind !== 'error' && runtime.missing.length > 0 ? (
              <p className="rounded-md border border-amber-600/40 bg-amber-600/5 p-3 text-sm text-amber-800 dark:border-amber-400/40 dark:text-amber-300">
                The preview has no element matching{' '}
                <code>{runtime.missing.join(', ')}</code>, so some controls may
                have no effect. Reset all files to restore the original markup.
              </p>
            ) : null}
          </div>
        </div>

        <div
          ref={errorRef}
          tabIndex={-1}
          hidden={runtime.kind !== 'error' && model.stateError === null}
          className="grid gap-4 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {runtime.kind === 'error' ? (
            <div className="rounded-md border border-red-600/40 bg-red-600/5 p-3 text-sm text-red-700 dark:border-red-500/40 dark:text-red-400">
              <p className="font-normal">The preview reported an error:</p>
              <ul className="mt-1 list-disc pl-5 font-mono text-xs">
                {runtime.errors.map((error, index) => (
                  <li key={`${index}-${error}`}>{error}</li>
                ))}
              </ul>
              <p className="mt-1">
                Fix the source, or reset the file to its original version.
              </p>
            </div>
          ) : null}

          {model.stateError ? (
            <div className="rounded-md border border-red-600/40 bg-red-600/5 p-3 text-sm text-red-700 dark:border-red-500/40 dark:text-red-400">
              <p>
                <code>{descriptor.stateFile.slice(1)}</code> is not valid:{' '}
                {model.stateError}
              </p>
              <p className="mt-1">
                The controls are paused and the preview uses the last valid
                state until the file is fixed.
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="mt-2"
                onClick={() => onResetFile(descriptor.stateFile)}
              >
                Reset {descriptor.stateFile.slice(1)}
              </Button>
            </div>
          ) : null}
        </div>

        <PlaygroundControls
          onFocus={revealControl}
          className={
            stickyPreview
              ? 'max-md:[&_:is(input,button)]:scroll-mt-(--preview-narrow)'
              : undefined
          }
          idPrefix={idPrefix}
          controls={descriptor.controls}
          state={model.validState}
          disabled={!hydrated || model.stateError !== null}
          onChange={(id, value) => dispatch({ id, type: 'control', value })}
        />
      </div>

      <p id={statusId} role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {!editorActive && !desktopSource ? children : null}
    </div>
  );
}
