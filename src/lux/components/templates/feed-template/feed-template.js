/**
 * Feed page with preview and scoring guide (docs/design/canvas/Feed.dc.html).
 *
 * `data` is the only input:
 * @typedef {object} FeedData
 * @property {{eyebrow: string, heading: string, lead: string, helpLabel?: string}} page
 * @property {{user: string|null, pending?: boolean}} preview The previewed user's directory value; null shows the signed-in user's feed.
 *   `pending` is true while a preview is loading: the search box keeps what was picked until it is false.
 *   With the feed in `error` and nothing pending, the box is empty, so any user can be picked.
 * @property {{title: string, message: string}|null} [previewNotice] Non-blocking notice above the feed, such as a preview
 *   name that matches no user (the feed then shows the signed-in user's own feed). Null or absent shows nothing.
 * @property {{value: string, label: string, description?: string}[]} directory Users offered by the preview search.
 * @property {{state: string, items: {value: string, name: string, email: string, lastSeen: string, actionLabel?: string}[]}} recentUsers
 * @property {{available: boolean, activeLabel: string, activeTip: string, unavailableLabel: string, unavailableTip: string, notice: {title: string, message: string}}} intent
 * @property {{state: string, items: object[]}} feed Ranked items as feed-card `item` objects, with scores.
 * @property {{summary: string, tags: {label: string, tone: string}[]}} ranking
 * @property {{steps: object[], simulator: object}} guide Scoring guide steps and simulator.
 * @property {{view?: 'cards'|'table', guideOpen?: boolean}} initial Starting view; the template owns it after the first render.
 *
 * Events: dbp-feed:preview-change {user}, dbp-feed:retry {} (the Retry of a card that failed to load). The template owns transient UI state only: view, flipped card and guide.
 */
import {html, css, noChange, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '@servicenow/aiux/aiux-components-alert';
import '../../molecules/page-header/page-header.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/segmented-control/segmented-control.js';
import '../../molecules/combobox/combobox.js';
import '../../molecules/user-tile/user-tile.js';
import '../../molecules/view-state/view-state.js';
import '../../molecules/overlay-panel/overlay-panel.js';
import '../../atoms/icon-button/icon-button.js';
import '../../atoms/status-badge/status-badge.js';
import '../../organisms/feed-card/feed-card.js';
import '../../organisms/data-table/data-table.js';
import '../../organisms/scoring-guide/scoring-guide.js';
import {emit} from '../../shared/events.js';
import {formatValue} from '../../shared/format.js';

const FOCUS_RING = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

const feedColumns = () => [
  {key: 'rank', label: i18n.getMessage('Rank'), type: 'number'},
  {key: 'title', label: i18n.getMessage('Widget'), type: 'text', rowHeader: true, width: 200},
  {key: 'final', label: i18n.getMessage('Final score'), type: 'number', sortable: true},
  {key: 'importance', label: i18n.getMessage('Importance'), type: 'number'},
  {key: 'intent', label: i18n.getMessage('Intent'), type: 'number'},
  {key: 'time', label: i18n.getMessage('Time sens.'), type: 'number'},
  {key: 'fatigue', label: i18n.getMessage('Fatigue'), type: 'number'},
  {key: 'boost', label: i18n.getMessage('Boost'), type: 'number'}
];

@customElement('x-2350307-dashboar-dashboard-boilerplate-feed-template')
export default class FeedTemplate extends AIUXElement {
  @property({type: Object, description: i18n.getMessage('Page data: preview, users, feed items and the scoring guide (see the typedef in this file)')})
  data = {};

  // Transient UI state: the template owns it.
  @state() _view = 'cards';
  @state() _flippedId = null;
  @state() _guideOpen = false;

  _seeded = false;

  static styles = [
    css`
      .preview-notice {
        display: flex;
        gap: 0.5rem;
        align-items: flex-start;
      }
      .notice-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .notice-title {
        font-weight: 600;
      }
      :host {
        display: block;
        min-width: 0;
      }
      /* The inner root is the size container; the page's @container rules measure it. */
      .root {
        container-type: inline-size;
        contain-intrinsic-inline-size: 20rem;
        min-width: 0;
        max-width: 100%;
      }
      .page {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
        min-height: 100%;
        box-sizing: border-box;
        padding: 16px;
        background: var(--color-base-200);
        color: var(--color-text-primary);
      }
      .controls {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-box, 12px);
        background: var(--color-base-100);
      }
      .combo {
        min-width: 0;
      }
      .actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 32px;
        padding: 0 12px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-field, 8px);
        background: var(--color-base-100);
        color: var(--color-text-primary);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .users,
      .cards {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .users > li,
      .cards > li {
        min-width: 0;
      }
      .cards > li {
        display: flex;
      }
      .cards > li > * {
        flex: 1 1 auto;
        min-width: 0;
      }
      .table-wrap {
        min-width: 0;
      }
      details {
        padding: 16px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-box, 12px);
        background: var(--color-base-100);
      }
      summary {
        cursor: pointer;
        font-weight: 600;
        min-height: 24px;
      }
      .tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 12px 0 0;
        padding: 0;
        list-style: none;
      }
      .summary-text {
        margin: 12px 0 0;
        font-size: 13px;
        color: var(--color-text-secondary);
      }
      .target:focus-visible {
        outline-style: solid;
        outline-width: 2px;
        outline-offset: 2px;
        outline-color: var(--color-primary);
      }
      .combo-row {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      @container (min-width: 40rem) {
        .page {
          padding: 24px;
        }
        .users,
        .cards {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .combo-row {
          flex-direction: row;
          align-items: flex-end;
        }
        .combo {
          flex: 1 1 320px;
          max-width: 460px;
        }
      }
      @container (min-width: 64rem) {
        .page {
          padding: 32px;
        }
        .users,
        .cards {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }
      @media (max-width: 39.99rem) {
        .target,
        .button {
          min-height: 44px;
        }
        summary {
          min-height: 44px;
          padding-block: 10px;
          display: list-item;
        }
      }
    `
  ];

  willUpdate() {
    // The starting view comes from the first data that has content; later data changes leave the UI state alone.
    if (!this._seeded && this.data && Object.keys(this.data).length > 0) {
      this._seeded = true;
      this._view = this.data.initial?.view ?? 'cards';
      this._guideOpen = !!this.data.initial?.guideOpen;
    }
  }

  updated(changed) {
    super.updated(changed);
    const settled = changed.get('data')?.preview?.pending && !this.data?.preview?.pending;
    this._focusAfterRetry(settled);
    // A preview change the user made here removes the control that had focus (a user tile or Back to my feed).
    // Focus then moves to the search combobox, which stays on the page in both states. A change the page makes on
    // its own (first data, URL or history) leaves focus where it is.
    const current = this.data?.preview?.user ?? null;
    if (this._focusOnPreview && this._lastPreview !== undefined && this._lastPreview !== current) {
      this._focusOnPreview = false;
      this._focusSearch();
    } else if (settled) {
      // The load ended (failed or superseded) without changing the preview: nothing is left to move focus for.
      this._focusOnPreview = false;
    }
    this._lastPreview = current;
  }

  // The card whose Retry was pressed, until that load ends. Loading removes the button, so focus moves to the
  // search box, unless the user has moved it elsewhere. A retry that fails again keeps the button and its focus.
  _retried = null;

  _focusAfterRetry(settled) {
    const card = this._retried;
    if (!card || this.data?.preview?.pending) return;
    if (this.data?.feed?.state !== 'error') {
      this._retried = null;
      if (this.renderRoot.activeElement === card) this._focusSearch();
    } else if (settled) {
      this._retried = null;
    }
  }

  _focusSearch() {
    const combo = this.renderRoot.querySelector('x-2350307-dashboar-dashboard-boilerplate-combobox');
    combo?.renderRoot?.querySelector('input')?.focus();
  }

  onRetry(event) {
    event.stopPropagation();
    this._retried = event.currentTarget;
    emit(this, 'dbp-feed:retry', {});
  }

  sectionState(section) {
    const known = ['loading', 'error', 'empty'];
    return section?.state && known.includes(section.state) ? section.state : 'ready';
  }

  previewUser(data) {
    const value = data.preview?.user ?? null;
    return value ? (data.directory ?? []).find((user) => user.value === value) ?? {value, label: value} : null;
  }

  onPreview(user) {
    this._focusOnPreview = true;
    emit(this, 'dbp-feed:preview-change', {user});
  }

  onFlip(item, event) {
    const flipped = event.detail.flipped;
    this._flippedId = flipped ? item.id : null;
  }

  renderControls(data, preview) {
    const directory = data.directory ?? [];
    const failed = data.feed?.state === 'error';
    // A failed first load brings no directory: offer the user the URL names, so that it can still be picked.
    const users = failed && !directory.length && preview ? [preview] : directory;
    // With nothing loaded for it, no user counts as the current one.
    const current = failed ? '' : (preview?.value ?? '');
    return html`<section class="controls" aria-label=${i18n.getMessage('Feed preview controls')}>
      <div class="combo-row">
        <div class="combo">
                      <x-2350307-dashboar-dashboard-boilerplate-combobox
              label=${i18n.getMessage('Preview as user')}
              placeholder=${i18n.getMessage('Search for a user…')}
              no-match-text=${i18n.getMessage('No users match this search')}
              min-chars="2"
              .options=${users.map((user) => ({value: user.value, label: user.label, description: user.description ?? '', avatar: true}))}
              .value=${this.data.preview?.pending ? noChange : live(current)}
              @dbp-combobox:select=${(event) => this.onPreview(event.detail.value)}
            ></x-2350307-dashboar-dashboard-boilerplate-combobox>
        </div>
        <div class="actions">
          <button type="button" class="button target ${FOCUS_RING}" aria-haspopup="dialog" @click=${() => (this._guideOpen = true)}>
            ${i18n.getMessage('Inspect pipeline')}
          </button>
          ${preview
            ? html`<button type="button" class="button target ${FOCUS_RING}" @click=${() => this.onPreview(null)}>
                ${i18n.getMessage('Back to my feed')}
              </button>`
            : nothing}
        </div>
      </div>
    </section>`;
  }

  renderRecentUsers(recent) {
    const state = this.sectionState(recent);
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${i18n.getMessage('Recent homepage users')} heading-level="2" state=${state} description=${i18n.getMessage('People who recently opened the portal. Pick one to preview their feed.')} @dbp-view-state:action=${this.onRetry}>
      <ul class="users" aria-label=${i18n.getMessage('Recent homepage users')}>
        ${(recent.items ?? []).map(
          (user) => html`<li><x-2350307-dashboar-dashboard-boilerplate-user-tile
            name=${user.name}
            email=${user.email}
            last-seen=${user.lastSeen ?? ''}
            action-label=${user.actionLabel || i18n.getMessage('View feed')}
            value=${user.value}
            @dbp-user-tile:select=${(event) => this.onPreview(event.detail.value)}
          ></x-2350307-dashboar-dashboard-boilerplate-user-tile></li>`
        )}
      </ul>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  renderCards(items) {
    return html`<ul class="cards" aria-label=${i18n.getMessage('Ranked feed cards')}>
      ${items.map(
        (item) => html`<li><x-2350307-dashboar-dashboard-boilerplate-feed-card
          .item=${item}
          ?flipped=${this._flippedId === item.id}
          @dbp-feed-card:flip=${(event) => this.onFlip(item, event)}
        ></x-2350307-dashboar-dashboard-boilerplate-feed-card></li>`
      )}
    </ul>`;
  }

  renderTable(items) {
    const rows = items.map((item) => ({
      id: item.id,
      rank: item.rank,
      title: item.title,
      final: item.scores?.final ?? null,
      importance: item.scores?.importance ?? null,
      intent: item.scores?.intent ?? null,
      time: item.scores?.time ?? null,
      fatigue: item.scores?.fatigue ?? 0,
      boost: item.scores?.boost ?? 0
    }));
    return html`<div class="table-wrap">
      <x-2350307-dashboar-dashboard-boilerplate-data-table
        caption=${i18n.getMessage('Ranked feed items')}
        .columns=${feedColumns()}
        .rows=${rows}
        zebra
        .minWidth=${720}
      ></x-2350307-dashboar-dashboard-boilerplate-data-table>
    </div>`;
  }

  renderFeed(data, preview) {
    const feed = data.feed ?? {};
    const items = Array.isArray(feed.items) ? feed.items : [];
    const state = this.sectionState(feed) === 'ready' && items.length === 0 ? 'empty' : this.sectionState(feed);
    const intent = data.intent ?? {};
    const title = preview ? i18n.getMessage('Feed for {0}', [preview.label]) : i18n.getMessage('Your feed');
    const badges = html`
      <x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone=${intent.available === false ? 'error' : 'success'} label=${intent.available === false ? intent.unavailableLabel : intent.activeLabel} tooltip=${intent.available === false ? intent.unavailableTip : intent.activeTip}></x-2350307-dashboar-dashboard-boilerplate-status-badge>
      <x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone="success" label=${i18n.getMessage('Access to portal')}></x-2350307-dashboar-dashboard-boilerplate-status-badge>
      <x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone="neutral" label=${items.length === 1 ? i18n.getMessage('1 ranked item') : i18n.getMessage('{0} ranked items', [formatValue(items.length, 'integer')])}></x-2350307-dashboar-dashboard-boilerplate-status-badge>
      ${preview ? html`<x-2350307-dashboar-dashboard-boilerplate-status-badge slot="badge" tone="warning" dot label=${i18n.getMessage('Preview mode — changes not recorded')}></x-2350307-dashboar-dashboard-boilerplate-status-badge>` : nothing}
    `;
    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card heading=${title} heading-level="2" state=${state} state-message=${i18n.getMessage('Nothing to rank yet')} @dbp-view-state:action=${this.onRetry}>
      ${badges}
      <x-2350307-dashboar-dashboard-boilerplate-segmented-control
        slot="actions"
        label=${i18n.getMessage('Feed presentation')}
        look="join"
        size="sm"
        .options=${[
          {value: 'cards', label: i18n.getMessage('Cards'), icon: 'grid'},
          {value: 'table', label: i18n.getMessage('Table'), icon: 'table'}
        ]}
        .value=${this._view}
        @dbp-segmented-control:change=${(event) => (this._view = event.detail.value)}
      ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>
      ${this._view === 'table' ? this.renderTable(items) : this.renderCards(items)}
      <details>
        <summary>${i18n.getMessage('Ranking details')}</summary>
        <p class="summary-text">${data.ranking?.summary ?? ''}</p>
        <ul class="tags" aria-label=${i18n.getMessage('Ranking legend')}>
          ${(data.ranking?.tags ?? []).map((tag) => html`<li><x-2350307-dashboar-dashboard-boilerplate-status-badge tone=${tag.tone} label=${tag.label}></x-2350307-dashboar-dashboard-boilerplate-status-badge></li>`)}
        </ul>
      </details>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }

  render() {
    const data = this.data ?? {};
    const page = data.page ?? {};
    const preview = this.previewUser(data);
    const degraded = !!preview && data.intent?.available === false;
    return html`<div class="root"><div class="page">
      <x-2350307-dashboar-dashboard-boilerplate-page-header eyebrow=${page.eyebrow ?? ''} heading=${page.heading ?? ''} lead=${page.lead ?? ''}>
        <x-2350307-dashboar-dashboard-boilerplate-icon-button
          slot="badges"
          icon="circle-question"
          label=${page.helpLabel ?? i18n.getMessage('How scoring works')}
          variant="ghost"
          haspopup="dialog"
          @dbp-icon-button:click=${() => (this._guideOpen = true)}
        ></x-2350307-dashboar-dashboard-boilerplate-icon-button>
      </x-2350307-dashboar-dashboard-boilerplate-page-header>

      ${this.renderControls(data, preview)}

      ${degraded
        ? html`<aiux-alert-message type="warning" alert-title=${data.intent.notice?.title ?? ''} message=${data.intent.notice?.message ?? ''}></aiux-alert-message>`
        : nothing}

      ${data.previewNotice
        ? html`<div class="aiux-alert aiux-alert-info preview-notice" role="status">
            ${icon({name: 'circle-info', size: 'sm'})}
            <span class="notice-text">
              <span class="notice-title">${data.previewNotice.title ?? ''}</span>
              <span class="notice-body">${data.previewNotice.message ?? ''}</span>
            </span>
          </div>`
        : nothing}

      ${preview ? nothing : this.renderRecentUsers(data.recentUsers ?? {})}

      ${this.renderFeed(data, preview)}

      <x-2350307-dashboar-dashboard-boilerplate-overlay-panel
        ?open=${this._guideOpen}
        placement="end"
        heading=${i18n.getMessage('How scoring works')}
        description=${i18n.getMessage('Ranking guide')}
        close-label=${i18n.getMessage('Close panel')}
        @dbp-overlay-panel:close=${() => (this._guideOpen = false)}
      >
          <x-2350307-dashboar-dashboard-boilerplate-scoring-guide
            .steps=${data.guide?.steps ?? []}
            .simulator=${data.guide?.simulator ?? null}
          ></x-2350307-dashboar-dashboard-boilerplate-scoring-guide>
      </x-2350307-dashboar-dashboard-boilerplate-overlay-panel>
    </div></div>`;
  }
}
