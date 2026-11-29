import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Authenticated, Unauthenticated, AuthLoading, useConvex, useConvexAuth, useMutation, useQuery, type ConvexReactClient } from 'convex/react';
import type { FunctionReference, FunctionReturnType } from 'convex/server';
import { useAuthActions } from '@convex-dev/auth/react';
import { api } from '../convex/_generated/api';
import { AuthPanel } from './ui/AuthPanel';
import { startGame } from './game/startGame';
import { State, MULTIPLAYER_PROFILE_CHANGED_EVENT } from './systems/GameState';
import { applyPenguinColor, PENGUIN_COLORS } from './sprites/pixelart';
import { blockUi, resetUiBlock, setLeaveHandler, unblockUi } from './systems/nav';
import type Phaser from 'phaser';
import { APP_VERSION } from './appVersion';
import { connectMultiplayer, pushVillageSnapshot, type MultiplayerConnection, type VillageSnapshot } from './systems/multiplayerClient';
import { multiplayerBridge } from './systems/multiplayerBridge';
import { setConvexWorldClient } from './systems/convexWorld';
import { hydrationFromCloudSave } from './systems/cloudSave';
import { setSledServerSnapshot } from './systems/sledRunClient';
import { validateProfileNames } from './systems/profileNameRules';
import { setLocalDisplayName } from './systems/localProfile';
import { beginTextEntry, endTextEntry, textEntryKeyAction } from './systems/textEntry';
import { getEmbedSession, hapticFeedback, isEmbedded, onNativeMessage, postToNative, subscribeEmbedSession } from './embed/nativeBridge';

// Game-styled confirmation dialog. ESC cancels via a capture-phase listener
// with stopPropagation so Phaser's own window keydown listener doesn't also
// see it (and e.g. reopen the pause menu underneath).
function ConfirmModal({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onCancel();
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  return (
    <div className="confirm-dim" onClick={onCancel}>
      <div className="confirm-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{body}</p>
        <div className="confirm-actions">
          <button type="button" className="btn ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="btn danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function NamesModal({
  initialPlayerName,
  onSave,
  onBack,
}: {
  initialPlayerName: string;
  onSave: (displayName: string, petName: string) => Promise<void>;
  onBack: () => void;
}) {
  const [displayName, setDisplayName] = useState(initialPlayerName);
  const [petName, setPetName] = useState(State.data.petName);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Phaser captures WASD / Space / I / P on the window, which swallowed most of
  // what you tried to type in here. Release the capture while the form is open.
  useEffect(() => {
    beginTextEntry();
    return () => endTextEntry();
  }, []);

  async function save() {
    setSaving(true);
    setError('');
    try {
      const names = validateProfileNames(displayName, petName);
      await onSave(names.displayName, names.petName);
      onBack();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Couldn’t save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="confirm-dim" onClick={onBack}>
      <form
        className="confirm-card"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        onKeyDown={(event) => {
          const action = textEntryKeyAction(event.key);
          // Escape belongs to the panel's own capture-phase handler, which has
          // already run by the time this fires — let it through. Everything else
          // is typing, so keep it from bubbling out to the shell's listeners.
          if (action === 'close') return;
          event.stopPropagation();
          if (action !== 'save') return;
          event.preventDefault();
          if (!saving) void save();
        }}
      >
        <h2>Change names</h2>
        <label className="name-field">
          Your name
          {/* Focused on open so the first keystroke lands in the field. */}
          <input autoFocus value={displayName} maxLength={20} autoComplete="off" onChange={(event) => setDisplayName(event.target.value)} />
        </label>
        <label className="name-field">
          Pet&apos;s name
          <input value={petName} maxLength={16} autoComplete="off" onChange={(event) => setPetName(event.target.value)} />
        </label>
        <p className="form-hint">Enter saves · Esc goes back</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="confirm-actions">
          <button type="button" className="btn ghost" onClick={onBack}>Back</button>
          <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}

function PlayChrome({
  userLabel,
  initialPlayerName = '',
  onLeave,
  leaveLabel,
  exitNote,
  onChangePet,
  onPenguinColor,
  onRename,
  children,
}: {
  userLabel: string;
  initialPlayerName?: string;
  onLeave: () => void;
  leaveLabel: string;
  exitNote: string;
  onChangePet?: () => void;
  onPenguinColor?: (id: string) => void;
  onRename?: (displayName: string, petName: string) => Promise<void>;
  children: ReactNode;
}) {
  // The game menu: root panel, colour picker, or change-pet confirm.
  const [panel, setPanel] = useState<'menu' | 'color' | 'pet' | 'names' | null>(null);
  const [menuIndex, setMenuIndex] = useState(0);

  const embedded = isEmbedded();

  // ESC in-game and the topbar button both open the menu. In the app the menu
  // is native, so every in-game "leave" opens it there instead.
  useEffect(() => {
    setLeaveHandler(() => (embedded ? postToNative({ type: 'openMenu' }) : setPanel('menu')));
    return () => setLeaveHandler(null);
  }, [embedded]);

  // Native menu actions arrive here. The latest callbacks are read through a
  // ref so the listener is registered once.
  const actionsRef = useRef({ onPenguinColor, onChangePet, onRename, initialPlayerName });
  actionsRef.current = { onPenguinColor, onChangePet, onRename, initialPlayerName };
  useEffect(() => {
    if (!embedded) return;
    const currentProfile = () => ({
      petName: State.data.petName,
      displayName: actionsRef.current.initialPlayerName,
      penguinColor: State.data.penguinColor ?? 'blue',
      coins: State.data.coins,
    });
    let lastSent = '';
    let lastCoins = State.data.coins;
    const sendProfile = () => {
      const profile = currentProfile();
      lastSent = JSON.stringify(profile);
      postToNative({ type: 'profile', profile });
    };
    // Coins and names change all over the game; a quick poll keeps the native
    // top bar current, and buzzes the phone on a win or a purchase, without
    // threading events through every scene.
    const watch = window.setInterval(() => {
      const coins = State.data.coins;
      if (coins > lastCoins) hapticFeedback('success');
      else if (coins < lastCoins) hapticFeedback('light');
      lastCoins = coins;
      if (JSON.stringify(currentProfile()) !== lastSent) sendProfile();
    }, 250);
    let menuBlocked = false;
    const off = onNativeMessage((message) => {
      const actions = actionsRef.current;
      switch (message.type) {
        case 'menu':
          if (message.open) sendProfile();
          if (message.open !== menuBlocked) {
            menuBlocked = message.open;
            if (menuBlocked) blockUi();
            else unblockUi();
          }
          break;
        case 'penguinColor':
          actions.onPenguinColor?.(message.id);
          sendProfile();
          break;
        case 'changePet':
          actions.onChangePet?.();
          break;
        case 'rename': {
          const reply = (error: string | null) =>
            postToNative({ type: 'renameResult', requestId: message.requestId, error });
          if (!actions.onRename) {
            reply('Sign in to change names');
            break;
          }
          actions
            .onRename(message.displayName, message.petName)
            .then(() => {
              reply(null);
              sendProfile();
            })
            .catch((cause: unknown) => reply(cause instanceof Error ? cause.message : 'Could not save names'));
          break;
        }
        case 'background':
          State.save();
          State.flushCloud();
          break;
        case 'foreground':
          State.reconcileElapsedDecay();
          break;
      }
    });
    sendProfile();
    return () => {
      off();
      window.clearInterval(watch);
      if (menuBlocked) unblockUi();
    };
  }, [embedded]);

  // While any shell panel is open, the Phaser scenes must stop moving the
  // player (keyboard/joystick input still reaches window listeners behind
  // the modal). blockUi() flips nav.isUiBlocked(), which the scenes gate on.
  useEffect(() => {
    if (!panel) return;
    blockUi();
    return () => unblockUi();
  }, [panel]);

  useEffect(() => {
    if (panel === 'menu') setMenuIndex(0);
  }, [panel]);

  const menuActions: { label: string; danger?: boolean; run: () => void }[] = [
    { label: 'Back to game', run: () => setPanel(null) },
  ];
  if (onRename) {
    menuActions.push({ label: 'Change names', run: () => setPanel('names') });
  }
  if (onPenguinColor) {
    menuActions.push({ label: 'Change penguin colour', run: () => setPanel('color') });
  }
  if (onChangePet) {
    menuActions.push({ label: 'Change pet', run: () => setPanel('pet') });
  }
  menuActions.push({ label: leaveLabel, danger: true, run: onLeave });

  // ESC closes; arrows/WASD move; Space/Enter/E confirm (root menu).
  useEffect(() => {
    if (!panel) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (panel === 'color' || panel === 'pet' || panel === 'names') setPanel('menu');
        else setPanel(null);
        return;
      }
      if (panel !== 'menu') return;
      const n = menuActions.length;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        e.stopPropagation();
        setMenuIndex((i) => (i - 1 + n) % n);
      } else if (
        e.key === 'ArrowDown' ||
        e.key === 's' ||
        e.key === 'S' ||
        e.key === 'ArrowRight' ||
        e.key === 'd' ||
        e.key === 'D'
      ) {
        e.preventDefault();
        e.stopPropagation();
        setMenuIndex((i) => (i + 1) % n);
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        e.stopPropagation();
        menuActions[menuIndex]?.run();
      }
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    // menuActions is rebuilt each render; length + labels are stable enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, menuIndex, leaveLabel, onLeave, onPenguinColor, onChangePet, onRename]);

  const currentColor = State.data.penguinColor ?? 'blue';

  return (
    <div className={`play-shell${embedded ? ' embedded' : ''}`}>
      {!embedded && (
        <header className="topbar">
          <button type="button" className="btn tiny back" onClick={() => setPanel('menu')}>
            Menu
          </button>
          <span className="topbar-brand">Pet Village</span>
          <span className="topbar-user">{userLabel}</span>
        </header>
      )}
      {children}
      {panel === 'menu' && (
        <div className="confirm-dim" onClick={() => setPanel(null)}>
          <div className="confirm-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Menu</h2>
            <p>{exitNote}</p>
            <div className="menu-list">
              {menuActions.map((action, i) => (
                <button
                  key={action.label}
                  type="button"
                  className={`btn wide${action.danger ? ' danger' : ' ghost'}${i === menuIndex ? ' menu-selected' : ''}`}
                  onMouseEnter={() => setMenuIndex(i)}
                  onClick={action.run}
                >
                  {action.label}
                </button>
              ))}
            </div>
            <p className="menu-hint">↑↓ / WASD · Space / E · ESC</p>
            <p className="menu-version">v{APP_VERSION}</p>
          </div>
        </div>
      )}
      {panel === 'names' && onRename && (
        <NamesModal
          initialPlayerName={initialPlayerName}
          onSave={onRename}
          onBack={() => setPanel('menu')}
        />
      )}
      {panel === 'color' && onPenguinColor && (
        <div className="confirm-dim" onClick={() => setPanel('menu')}>
          <div className="confirm-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Penguin colour</h2>
            <div className="color-grid">
              {Object.entries(PENGUIN_COLORS).map(([id, def]) => (
                <button
                  key={id}
                  type="button"
                  className={`color-swatch${id === currentColor ? ' current' : ''}`}
                  style={{ background: def.v }}
                  title={def.label}
                  aria-label={def.label}
                  onClick={() => {
                    onPenguinColor(id);
                    setPanel(null);
                  }}
                />
              ))}
            </div>
            <div className="menu-list">
              <button type="button" className="btn ghost wide" onClick={() => setPanel('menu')}>
                Back
              </button>
            </div>
          </div>
        </div>
      )}
      {panel === 'pet' && onChangePet && (
        <ConfirmModal
          title="Change pet?"
          body="You’ll choose a new pet and name it. Your coins, house, items and clothes stay."
          confirmLabel="Change pet"
          cancelLabel={`Keep ${State.data.petName || 'your pet'}`}
          onConfirm={() => {
            setPanel(null);
            onChangePet();
          }}
          onCancel={() => setPanel('menu')}
        />
      )}
    </div>
  );
}

/**
 * Feed a Convex query into a sink that is not React.
 *
 * `useQuery` re-renders its component on every server patch, and the village
 * publishes one for every step any player takes — plus one per Sled Run tick
 * (20/s) to everyone signed in, racing or not. None of that is drawn by React:
 * it reaches Phaser through module-level sinks. Watching the query imperatively
 * keeps those patches off the render path, where they were re-rendering the
 * whole play shell dozens of times a second and stealing frames from the game
 * loop.
 */
function useConvexSink<Query extends FunctionReference<'query'>>(
  convex: ConvexReactClient,
  query: Query,
  sink: (value: FunctionReturnType<Query>) => void,
) {
  useEffect(() => {
    const watch = convex.watchQuery(query, {});
    const publish = () => {
      let value: FunctionReturnType<Query> | undefined;
      try {
        value = watch.localQueryResult();
      } catch (error) {
        console.warn('Village subscription failed', error);
        return;
      }
      // Undefined is "not loaded yet", not an empty village — the sinks keep
      // showing the last snapshot until a real one lands.
      if (value === undefined) return;
      sink(value);
    };
    const unsubscribe = watch.onUpdate(publish);
    // onUpdate only fires on *changes*, so a result the client already holds
    // (a remount inside one session) needs reading out by hand.
    publish();
    return unsubscribe;
  }, [convex, query, sink]);
}

// Module scope so their identities are stable across renders and the
// subscriptions above are never torn down and rebuilt.
function publishVillage(snapshot: FunctionReturnType<typeof api.world.snapshot>) {
  pushVillageSnapshot((snapshot as VillageSnapshot | null) ?? null);
}

function publishSled(snapshot: FunctionReturnType<typeof api.sled.snapshot>) {
  setSledServerSnapshot(snapshot ?? null);
}

function CloudGameWithAuthActions() {
  const { signOut } = useAuthActions();
  return <CloudGame signOut={signOut} />;
}

function CloudGame({ signOut }: { signOut: () => Promise<void> | void }) {
  const upsert = useMutation(api.saves.upsertMine);
  const viewer = useQuery(api.users.viewer);
  const updateNames = useMutation(api.profiles.updateMine);
  const convex = useConvex();
  const [hydrated, setHydrated] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const hydratedRef = useRef(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const wakeMultiplayerRetryRef = useRef<(() => void) | null>(null);

  // The nametag over your own penguin lives in Phaser, which never sees the
  // Convex profile — publish the name here so it (and renames) reach it.
  useEffect(() => {
    setLocalDisplayName(viewer?.name ?? '');
  }, [viewer?.name]);

  useEffect(() => {
    State.setCloudSaver((data) => {
      void upsert(data)
        .then(({ petName }) => State.applyCanonicalPetName(data.petName, petName))
        .catch((error) => console.warn('Could not save game progress', error));
    });
    State.setAdoptionSaver(async (data) => {
      const { petName } = await upsert(data);
      State.applyCanonicalPetName(data.petName, petName);
    });
    return () => {
      // Flush any pending debounced write before dropping the saver —
      // the other order silently discards it.
      State.flushCloud();
      State.setCloudSaver(null);
      State.setAdoptionSaver(null);
    };
  }, [upsert]);

  // Hydrate exactly once, from the first cloud snapshot, then drop the
  // subscription. Every save echoes back through it; re-hydrating from an echo
  // would clobber anything the player did since that (already stale) snapshot
  // was taken, and staying subscribed re-rendered the whole shell on every
  // autosave for a value that is read once. Declared after the saver effect so
  // the `State.save()` below always has somewhere to write.
  useEffect(() => {
    if (hydratedRef.current) return;
    const watch = convex.watchQuery(api.saves.getMine, {});
    let unsubscribe = () => {};
    const consume = () => {
      if (hydratedRef.current) return;
      let cloudSave: FunctionReturnType<typeof api.saves.getMine> | undefined;
      try {
        cloudSave = watch.localQueryResult();
      } catch (error) {
        console.warn('Could not load your saved village', error);
        return;
      }
      if (cloudSave === undefined) return;
      hydratedRef.current = true;
      unsubscribe();

      if (cloudSave) {
        State.hydrate(hydrationFromCloudSave(cloudSave, State.data.bestSkipRope));
        // hydrate() applied offline decay locally; push that (and the fresh
        // lastSeen) to the cloud so an immediate sign-out can't leave the
        // cloud stale. The saver was registered by the effect above on mount.
        State.save();
      } else {
        void upsert(State.snapshot());
      }
      setHydrated(true);
    };
    unsubscribe = watch.onUpdate(consume);
    consume();
    return () => unsubscribe();
  }, [convex, upsert]);

  useEffect(() => {
    setConvexWorldClient({
      join: (penguinColor) => convex.mutation(api.world.join, { penguinColor }),
      leave: (sessionId) => convex.mutation(api.world.leave, { sessionId }),
      move: (args) => convex.mutation(api.world.move, args),
      setActive: (args) => convex.mutation(api.world.setActive, args),
      setActivity: (sessionId, activity) => convex.mutation(api.world.setActivity, { sessionId, activity }),
      refreshProfile: (sessionId, penguinColor) => convex.mutation(api.world.refreshProfile, { sessionId, penguinColor }),
      wave: (sessionId, targetSessionId) => convex.mutation(api.world.wave, { sessionId, targetSessionId }),
      emote: (sessionId, emote) => convex.mutation(api.world.emote, { sessionId, emote }),
      petEmote: (sessionId, expression) => convex.mutation(api.world.petEmote, { sessionId, expression }),
      chat: (sessionId, text) => convex.mutation(api.world.chat, { sessionId, text }),
      sledJoin: (args) => convex.mutation(api.sled.join, args),
      sledLeave: (sessionId) => convex.mutation(api.sled.leave, { sessionId }),
      sledDifficulty: (sessionId, difficulty) => convex.mutation(api.sled.setDifficulty, { sessionId, difficulty }),
      sledStart: (sessionId) => convex.mutation(api.sled.start, { sessionId }),
      sledInput: (sessionId, steering, seq) => convex.mutation(api.sled.input, { sessionId, steering, seq }),
      sledHit: (sessionId, itemId) => convex.mutation(api.sled.hit, { sessionId, itemId }),
    });
    return () => setConvexWorldClient(null);
  }, [convex]);

  useConvexSink(convex, api.world.snapshot, publishVillage);
  useConvexSink(convex, api.sled.snapshot, publishSled);

  // The sinks are module state and outlive this component. Signing out has to
  // empty them, or the next player to sign in on the same page starts out
  // looking at the previous one's village.
  useEffect(() => () => {
    pushVillageSnapshot(null);
    setSledServerSnapshot(null);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    let cancelled = false;
    let connection: MultiplayerConnection | undefined;
    const isCurrent = () => !cancelled;

    void (async () => {
      let delayMs = 1_000;
      while (!cancelled) {
        try {
          connection = await connectMultiplayer(State.data.penguinColor ?? 'blue', isCurrent);
          delayMs = 1_000;
          await connection.closed;
          connection = undefined;
        } catch (error) {
          if (!cancelled && !(error instanceof Error && error.message === 'Stale multiplayer connection')) {
            console.warn('Multiplayer unavailable; retrying in solo mode', error);
          }
        }
        if (!cancelled) {
          await new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timer);
              if (wakeMultiplayerRetryRef.current === finish) wakeMultiplayerRetryRef.current = null;
              resolve();
            };
            const timer = window.setTimeout(finish, delayMs);
            wakeMultiplayerRetryRef.current = finish;
          });
          delayMs = Math.min(delayMs * 2, 10_000);
        }
      }
    })();

    return () => {
      cancelled = true;
      wakeMultiplayerRetryRef.current?.();
      wakeMultiplayerRetryRef.current = null;
      void connection?.disconnect();
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    let publishTimer: number | null = null;
    const publish = () => {
      if (publishTimer !== null) window.clearTimeout(publishTimer);
      publishTimer = window.setTimeout(() => {
        publishTimer = null;
        void (async () => {
          const snapshot = State.snapshot();
          const { petName } = await upsert(snapshot);
          State.applyCanonicalPetName(snapshot.petName, petName);
          multiplayerBridge.updateProfile('convex');
          // If ticket admission was backing off (for example while the player was
          // still on the adoption screen), retry immediately now that the
          // canonical profile exists.
          wakeMultiplayerRetryRef.current?.();
        })().catch((error) => console.warn('Could not publish pet profile update', error));
      }, 250);
    };
    window.addEventListener(MULTIPLAYER_PROFILE_CHANGED_EVENT, publish);
    return () => {
      window.removeEventListener(MULTIPLAYER_PROFILE_CHANGED_EVENT, publish);
      if (publishTimer !== null) window.clearTimeout(publishTimer);
    };
  }, [hydrated, upsert]);

  useEffect(() => {
    if (!hydrated || !hostRef.current) return;
    resetUiBlock();
    // Only a full application launch may restore a durable Town pose. A
    // change-pet remount keeps the existing multiplayer room/sequence and must
    // re-enter at a server-approved spawn instead.
    const game = startGame(hostRef.current, { restoreTownPosition: gameKey === 0 });
    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
      resetUiBlock();
    };
  }, [hydrated, gameKey]);

  // Swap the penguin's colourway on the running game; scenes rebind their
  // sprites to the regenerated textures on the next frame.
  function penguinColor(id: string) {
    State.setPenguinColor(id);
    const scene = gameRef.current?.scene.getScenes(true)[0];
    if (scene) applyPenguinColor(scene, id);
    void (async () => {
      await upsert(State.snapshot());
      multiplayerBridge.updateProfile('convex');
    })().catch((error) => console.warn('Could not publish penguin colour update', error));
  }

  async function rename(displayName: string, petName: string) {
    const saved = await updateNames({ displayName, petName });
    State.renamePet(saved.petName);
    await upsert(State.snapshot());
    multiplayerBridge.updateProfile('convex');
  }

  // Return to adopt without wiping the village; push the adopt=false
  // snapshot so cloud matches. Hydration is one-shot, so the echo is fine.
  function changePet() {
    gameRef.current?.destroy(true);
    gameRef.current = null;
    State.resetToPetSelect();
    State.save();
    State.flushCloud();
    setGameKey((k) => k + 1);
  }

  if (!hydrated) {
    return (
      <div className="boot">
        <div className="boot-stack">
          <p className="boot-title">PET VILLAGE</p>
          <p className="boot-status">Loading your village…</p>
          <div className="boot-bar" aria-hidden>
            <div className="boot-bar-fill" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <PlayChrome
      userLabel={viewer?.name ?? 'Signed in'}
      initialPlayerName={viewer?.name ?? ''}
      leaveLabel="Sign out"
      exitNote="Saved to your account."
      onLeave={() => {
        // save() persists locally and arms the cloud debounce; flushCloud()
        // fires it now, so hydrated decay reaches the cloud before sign-out.
        State.save();
        State.flushCloud();
        void signOut();
      }}
      onChangePet={changePet}
      onPenguinColor={penguinColor}
      onRename={rename}
    >
      <div ref={hostRef} id="game" className="game-host" />
    </PlayChrome>
  );
}

function GuestGame({ onBack }: { onBack: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [gameKey, setGameKey] = useState(0);

  useEffect(() => {
    State.setCloudSaver(null);
    State.setAdoptionSaver(null);
    // Guests have no profile name; the nametag falls back to "You".
    setLocalDisplayName('');
    if (!hostRef.current) return;
    resetUiBlock();
    const game = startGame(hostRef.current, { restoreTownPosition: gameKey === 0 });
    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
      resetUiBlock();
    };
  }, [gameKey]);

  function penguinColor(id: string) {
    State.setPenguinColor(id);
    const scene = gameRef.current?.scene.getScenes(true)[0];
    if (scene) applyPenguinColor(scene, id);
  }

  // PlayChrome's "Change pet?" modal has already confirmed by the time
  // this runs. Guest saves are local-only, so no cloud write here.
  function changePet() {
    gameRef.current?.destroy(true);
    gameRef.current = null;
    State.resetToPetSelect();
    setGameKey((k) => k + 1);
  }

  return (
    <PlayChrome
      userLabel="Guest"
      leaveLabel="Sign in"
      exitNote="Guest. Saved on this device only."
      onLeave={onBack}
      onChangePet={changePet}
      onPenguinColor={penguinColor}
    >
      <div ref={hostRef} id="game" className="game-host" />
    </PlayChrome>
  );
}

export function App() {
  const { isAuthenticated } = useConvexAuth();
  const [guest, setGuest] = useState(false);

  if (guest && !isAuthenticated) {
    return <GuestGame onBack={() => setGuest(false)} />;
  }

  return (
    <>
      <AuthLoading>
        <div className="boot">
          <div className="boot-stack">
            <p className="boot-title">PET VILLAGE</p>
            <p className="boot-status">Opening the village gates…</p>
            <div className="boot-bar" aria-hidden>
              <div className="boot-bar-fill" />
            </div>
          </div>
        </div>
      </AuthLoading>
      <Unauthenticated>
        <AuthPanel onGuest={() => setGuest(true)} />
      </Unauthenticated>
      <Authenticated>
        <CloudGameWithAuthActions />
      </Authenticated>
    </>
  );
}

function BootScreen({ status }: { status: string }) {
  return (
    <div className="boot">
      <div className="boot-stack">
        <p className="boot-title">PET VILLAGE</p>
        <p className="boot-status">{status}</p>
        <div className="boot-bar" aria-hidden>
          <div className="boot-bar-fill" />
        </div>
      </div>
    </div>
  );
}

/**
 * The game inside the native app. Native decides who is playing and owns
 * sign-in, sign-out and the menu; this only renders the matching game.
 */
export function EmbeddedApp() {
  const session = useSyncExternalStore(subscribeEmbedSession, getEmbedSession);
  useEffect(() => postToNative({ type: 'ready' }), []);

  if (session === null) return <BootScreen status="Opening the village gates…" />;
  if (session.mode === 'guest') {
    return <GuestGame onBack={() => postToNative({ type: 'openMenu' })} />;
  }
  return (
    <>
      <AuthLoading>
        <BootScreen status="Opening the village gates…" />
      </AuthLoading>
      <Unauthenticated>
        <BootScreen status="Opening the village gates…" />
        {session.token !== null && <TokenRejected />}
      </Unauthenticated>
      <Authenticated>
        <CloudGame signOut={() => postToNative({ type: 'authExpired' })} />
      </Authenticated>
    </>
  );
}

/**
 * Mounted only when native gave us a token yet Convex still says
 * unauthenticated: the server rejected it. Native already has `ready`, so its
 * loading timeout won't fire; tell it, so it can sign in again.
 */
function TokenRejected() {
  useEffect(() => postToNative({ type: 'authExpired' }), []);
  return null;
}
