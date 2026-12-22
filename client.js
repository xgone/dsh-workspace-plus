window.__ModuleLoader__.load({
  id: 'dsh-workspace-plus',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const zh = {
      'failed.one': '{n} 个会话运行出错，未读',
      'failed.other': '{n} 个会话运行出错，未读',
      'pending.one': '{n} 个会话等待回答、审批或计划待审',
      'pending.other': '{n} 个会话等待回答、审批或计划待审',
      'completed.one': '{n} 个会话已完成，未读',
      'completed.other': '{n} 个会话已完成，未读',
    };
    const en = {
      'failed.one': '{n} session failed and is unread',
      'failed.other': '{n} sessions failed and are unread',
      'pending.one': '{n} session awaits an answer, approval or plan review',
      'pending.other': '{n} sessions await an answer, approval or plan review',
      'completed.one': '{n} completed session is unread',
      'completed.other': '{n} completed sessions are unread',
    };

    /** The worst outstanding state determines the one dot displayed on a Workspace. */
    function summarize(ids, statuses) {
      const counts = { failed: 0, pending: 0, completed: 0 };
      for (const id of ids) {
        const status = statuses.get(id);
        if (!status) continue;
        const kind = status.pendingInteraction?.kind;
        if (kind === 'question' || kind === 'approval' || kind === 'plan-review') {
          counts.pending++;
        } else if (status.completionUnread && status.completionFailed) {
          counts.failed++;
        } else if (status.completionUnread) {
          counts.completed++;
        }
      }
      return { counts, level: counts.failed ? 'failed' : counts.pending ? 'pending' : counts.completed ? 'completed' : null };
    }

    return {
      inject: ['slots', 'locale', 'uiSession', 'uiSession.sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('dsh-workspace-plus', { zh, en }), 'dsh-workspace-plus: labels');
        const t = ctx.locale.bind('dsh-workspace-plus');
        const status = ctx.uiSession.sessionStatus;
        function WorkspaceStatus({ sessionIds }) {
          const statuses = React.useSyncExternalStore(status.subscribe, status.getSnapshot, status.getSnapshot);
          // Rerender labels when the user changes the application language.
          const locale = React.useSyncExternalStore(
            listener => ctx.locale.subscribe(listener),
            () => ctx.locale.getSnapshot(),
            () => ctx.locale.getSnapshot(),
          );
          const { counts, level } = summarize(sessionIds, statuses);
          if (!level) return null;
          const labelOf = (kind, n) => t(`${kind}.${n === 1 ? 'one' : 'other'}`, { n });
          const label = [counts.failed && labelOf('failed', counts.failed),
            counts.pending && labelOf('pending', counts.pending),
            counts.completed && labelOf('completed', counts.completed)].filter(Boolean).join(locale.active === 'zh' ? '；' : '; ');
          return h('span', {
            role: 'img', 'aria-label': label,
            style: {
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              flex: 'none', width: 20, height: 20,
            },
          }, h('span', {
            'aria-hidden': true,
            style: {
              display: 'block', width: 6, height: 6, borderRadius: '50%', cornerShape: 'round',
              boxSizing: 'border-box',
              backgroundColor: level === 'completed' ? 'transparent'
                : `var(--dsw-alias-state-${level === 'failed' ? 'error' : 'warn'}-primary)`,
              border: level === 'completed' ? '1.5px solid var(--dsw-alias-state-success-primary)' : 'none',
            },
          }));
        }
        ctx.slots.inject('sidebar.workspace.row.status', () => ctx.slots.register({
          name: 'sidebar.workspace.row.status', id: 'dsh-workspace-plus', order: 10,
        }, WorkspaceStatus));
      },
    };
  },
});
