import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import '../../atoms/kind-chip/kind-chip.js';
import '../../atoms/status-badge/status-badge.js';
import '../../molecules/segmented-control/segmented-control.js';
import '../../molecules/view-state/view-state.js';

/* eslint-disable @servicenow/aiux-a11y/no-noninteractive-tabindex -- payload regions are labelled and focusable by design so keyboard users can scroll long text */

// Status → badge tone. Failed is always labelled, so colour is never the only cue.
const TONE = {error: 'error', success: 'success', running: 'info'};

function statusLabel(status) {
  if (status === 'error') return i18n.getMessage('Failed');
  if (status === 'running') return i18n.getMessage('Running');
  if (status === 'success') return i18n.getMessage('Completed');
  return i18n.getMessage('Not recorded');
}

/**
 * Details of one trace node. A single polite live region (always rendered, with
 * a short hidden summary) announces each selection; the content and the empty
 * state are siblings of it. Preview shows the recorded facts and payloads; Scores
 * shows the outcome and the scores. Payloads are focusable scroll regions.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-node-inspector')
export default class NodeInspector extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Selected node: kind, label, status, timing, badges, request, output, error and scores; null shows the empty state')})
  node = null;

  @property({type: String, description: i18n.getMessage('Shown view: preview or scores')})
  view = 'preview';

  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
      min-width: 0;
      max-width: 100%;
    }
    .root,
    .stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    h2 {
      margin: 6px 0 0;
      font-size: 18px;
      line-height: 24px;
      font-weight: 600;
      color: var(--color-text-primary);
      overflow-wrap: anywhere;
    }
    .caption {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .facts {
      display: grid;
      grid-template-columns: 120px minmax(0, 1fr);
      gap: 8px 12px;
      margin: 0;
      font-size: 13px;
      line-height: 18px;
    }
    .facts dt {
      color: var(--color-text-tertiary);
    }
    .facts dd {
      margin: 0;
      min-width: 0;
      text-align: start;
      overflow-wrap: anywhere;
    }
    .facts dd.mono {
      font-family: var(--font-mono);
    }
    .eyebrow {
      margin: 0 0 6px;
      font-size: 11px;
      line-height: 16px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-text-tertiary);
    }
    pre {
      margin: 0;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--color-base-200);
      color: var(--color-text-primary);
      font-family: var(--font-mono);
      font-size: 13px;
      line-height: 18px;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      max-height: 120px;
      overflow: auto;
    }
    /* Error-soft fill with primary text: the error colour carries the edge and the
       label, so the body text keeps at least 4.5:1 in both themes. */
    pre.recorded {
      background: color-mix(in oklab, var(--color-error) 12%, var(--color-base-100));
      color: var(--color-text-primary);
      box-shadow: inset 3px 0 0 var(--color-error);
      max-height: none;
    }
    .scroll {
      border-radius: 8px;
    }
    .scroll:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
    .block {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    @media (forced-colors: active) {
      pre.recorded {
        forced-color-adjust: none;
        background: Canvas;
        color: CanvasText;
        border: 1px solid CanvasText;
        box-shadow: none;
      }
      .scroll:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _onView(event) {
    // Uncontrolled: the switch updates the view itself and also tells the page.
    this.view = event.detail.value === 'scores' ? 'scores' : 'preview';
    emit(this, 'dbp-node-inspector:view-change', {view: this.view});
  }

  _block(title, text) {
    return html`<div class="block">
      <p class="eyebrow">${title}</p>
      <div class="scroll" role="region" tabindex="0" aria-label=${title}>
        <pre>${text || '—'}</pre>
      </div>
    </div>`;
  }

  _preview(node) {
    return html`<div class="stack">
      <dl class="facts">
        <dt>${i18n.getMessage('Type')}</dt>
        <dd>${node.type || '—'}</dd>
        <dt>${i18n.getMessage('Source ID')}</dt>
        <dd class="mono">${node.sourceId || '—'}</dd>
        <dt>${i18n.getMessage('Recorded')}</dt>
        <dd>${node.recordedText || '—'}</dd>
      </dl>
      ${node.error
        ? html`<div class="block">
            <p class="eyebrow">${i18n.getMessage('Recorded error')}</p>
            <div class="scroll" role="region" tabindex="0" aria-label=${i18n.getMessage('Recorded error')}>
              <pre class="recorded">${node.error}</pre>
            </div>
          </div>`
        : nothing}
      ${this._block(node.requestTitle || i18n.getMessage('Request'), node.request)}
      ${this._block(node.outputTitle || i18n.getMessage('Output'), node.output)}
      <p class="caption">${i18n.getMessage('Payloads are bounded previews. Prompt and response bodies are not collected.')}</p>
    </div>`;
  }

  _scores(node) {
    const scores = Array.isArray(node.scores) ? node.scores : [];
    return html`<div class="stack">
      <div class="badges">
        ${scores.length === 0
          ? html`<span class="caption">${i18n.getMessage('Not scored')}</span>`
          : scores.map(
              (score) => html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
                tone=${score.tone || 'neutral'}
                label=${score.label}
              ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
            )}
      </div>
      <p class="caption">${i18n.getMessage("Human scores are added with the rubric in the graph view inspector. Executions inherit their turn's score.")}</p>
    </div>`;
  }

  _content(node, view) {
    return html`<div class="stack">
      <div class="head">
        <div class="block">
          ${node.kind
            ? html`<x-2350307-dashboar-dashboard-boilerplate-kind-chip kind=${node.kind}></x-2350307-dashboar-dashboard-boilerplate-kind-chip>`
            : nothing}
          ${node.label ? html`<h2>${node.label}</h2>` : nothing}
          ${node.startedText
            ? html`<p class="caption">${i18n.getMessage('Started {0}', [node.startedText])}</p>`
            : nothing}
        </div>
        <x-2350307-dashboar-dashboard-boilerplate-status-badge
          tone=${TONE[node.status] ?? 'neutral'}
          label=${statusLabel(node.status)}
        ></x-2350307-dashboar-dashboard-boilerplate-status-badge>
      </div>
      <div class="badges">
        ${node.latencyText
          ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
              tone="neutral"
              label=${i18n.getMessage('Latency: {0}', [node.latencyText])}
            ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
          : nothing}
        ${[node.tokensText, node.modelText, node.costText].filter(Boolean).map(
          (text) => html`<x-2350307-dashboar-dashboard-boilerplate-status-badge tone="neutral" label=${text}></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
        )}
      </div>
      <x-2350307-dashboar-dashboard-boilerplate-segmented-control
        label=${i18n.getMessage('Observation detail')}
        .options=${[
          {value: 'preview', label: i18n.getMessage('Preview')},
          {value: 'scores', label: i18n.getMessage('Scores')}
        ]}
        value=${view}
        @dbp-segmented-control:change=${this._onView}
      ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>
      ${view === 'scores' ? this._scores(node) : this._preview(node)}
      <slot name="extra"></slot>
    </div>`;
  }

  render() {
    const node = this.node;
    const view = this.view === 'scores' ? 'scores' : 'preview';
    const summary = node
      ? i18n.getMessage('{0}, {1}, {2}', [node.label || '', node.kind || '', statusLabel(node.status)])
      : i18n.getMessage('No node selected');
    return html`<div class="root">
      <p class="sr-only" aria-live="polite">${summary}</p>
      ${node
        ? this._content(node, view)
        : html`<x-2350307-dashboar-dashboard-boilerplate-view-state
            state="empty"
            heading=${i18n.getMessage('Select a node')}
            body=${i18n.getMessage('Choose an execution in the tree or the waterfall to see its details.')}
          ></x-2350307-dashboar-dashboard-boilerplate-view-state>`}
    </div>`;
  }
}
