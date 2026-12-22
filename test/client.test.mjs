import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

test('registered Workspace decoration updates priority and clears after reading', () => {
  let module;
  let component;
  let statuses = new Map();
  const React = {
    createElement(type, props, ...children) { return { type, props, children }; },
    useSyncExternalStore(_subscribe, snapshot) { return snapshot(); },
  };
  const ctx = {
    effect(factory) { factory(); },
    locale: {
      register() { return () => {}; },
      bind() { return (key, { n }) => `${key}:${n}`; },
      subscribe() { return () => {}; },
      getSnapshot() { return { active: 'zh' }; },
    },
    uiSession: { sessionStatus: {
      getSnapshot: () => statuses,
      subscribe: () => () => {},
    } },
    slots: {
      inject(name, register) {
        assert.equal(name, 'sidebar.workspace.row.status');
        register();
      },
      register(options, entry) {
        assert.equal(options.id, 'dsh-workspace-plus');
        component = entry;
      },
    },
  };
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { module = value; } } },
  });
  module.factory(() => React).apply(ctx);
  const badge = () => component({ sessionIds: ['done', 'approve', 'question', 'archived'] });

  statuses = new Map([['done', { completionUnread: true }]]);
  assert.match(badge().children[0].props.style.border, /success/);
  statuses.set('approve', { pendingInteraction: { kind: 'approval' } });
  assert.match(badge().children[0].props.style.backgroundColor, /warn/);
  statuses.set('question', { pendingInteraction: { kind: 'question' } });
  assert.match(badge().children[0].props.style.backgroundColor, /warn/);
  statuses.set('error', { completionUnread: true, completionFailed: true });
  assert.match(component({ sessionIds: ['done', 'approve', 'question', 'error'] }).children[0].props.style.backgroundColor, /error/);
  assert.match(badge().props['aria-label'], /pending\.other:2.*completed\.one:1/);
  statuses.delete('question');
  statuses.delete('approve');
  statuses.set('done', { completionUnread: false });
  assert.equal(badge(), null);
});
