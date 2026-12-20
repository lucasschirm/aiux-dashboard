import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import '@servicenow/aiux/aiux-components-alert';
import '../../molecules/breadcrumbs/breadcrumbs.js';
import '../../molecules/funnel-chart/funnel-chart.js';
import '../../molecules/histogram/histogram.js';
import '../../molecules/bar-list/bar-list.js';
import '../../atoms/status-badge/status-badge.js';
import {emit} from '../../shared/events.js';
import {safeHref} from '../../shared/url.js';

// Focus ring for every focusable control (conventions: explicit form).
const FOCUS_RING =
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

// Suggestion tone -> packaged alert type. Tones without an alert type fall back to info.
const ALERT_TYPE = {success: 'success', warning: 'warning', serious: 'warning', error: 'error', info: 'info'};

// Lists of data render their own empty text; a null or missing list is an empty list.
const list = (value) => (Array.isArray(value) ? value : []);

// Text from data, or '' when the value is missing or blank.
const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');

/**
 * Detail panel for one leaderboard widget: breadcrumbs back to the list, the name, health
 * and active badges, the suggested action, the lifecycle funnel, the rank histogram and
 * how users engaged. Null metrics render as an em dash or an empty state, never as NaN.
 * Designed as the content of an open `overlay-panel`; the panel supplies the surface.
 *
 * Footer slot usage: set `external-actions` to render no footer, then place Close and
 * the "Edit widget in Admin" link in the `footer` slot of the `overlay-panel`. The Close
 * control there emits `dbp-widget-detail:close` on this element through the host.
 * `hide-heading` omits the h2 when the panel already shows the widget name; the section
 * is then named by `heading`.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-widget-detail')
export default class WidgetDetail extends AIUXElement {
  @property({
    type: Object,
    description: i18n.getMessage(
      'Widget as {name, key, type, source, boostTier, health, active, suggestion, lifecycle, rankAvgText, rankBins, engagement, editHref}'
    )
  })
  widget = {};

  @property({
    type: Boolean,
    attribute: 'external-actions',
    description: i18n.getMessage('Render no footer; the panel footer supplies Close and the edit link')
  })
  externalActions = false;

  @property({
    type: Boolean,
    attribute: 'hide-heading',
    description: i18n.getMessage('Omit the visible name; the panel supplies it and the section is named by the heading')
  })
  hideHeading = false;

  /** The widget name, the title of this panel. */
  get heading() {
    return text(this.widget?.name);
  }

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .wd {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }
    .head {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .title {
      margin: 0;
      font-size: 20px;
      line-height: 28px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .caption,
    .empty,
    .section-caption {
      margin: 0;
      font-size: 12px;
      color: var(--color-text-tertiary);
      overflow-wrap: anywhere;
    }
    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    .section-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .alert {
      width: 100%;
      min-width: 0;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      min-width: 0;
      padding-block-start: 12px;
      border-top: 1px solid var(--color-border-subtle);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 24px;
      max-width: 100%;
      text-decoration: none;
    }
    /* Touch targets follow the viewport (device size), never the component width. */
    @media (max-width: 39.99rem) {
      .btn {
        min-height: 44px;
      }
      .foot .btn {
        flex: 1 1 auto;
        justify-content: center;
      }
    }
    @media (forced-colors: active) {
      .foot {
        border-top-color: CanvasText;
      }
      .wd button:focus-visible,
      .wd a:focus-visible {
        outline-color: Highlight;
      }
    }
  `;

  _close() {
    emit(this, 'dbp-widget-detail:close', {});
  }

  _renderHealth(widget) {
    const badges = [];
    const health = widget.health;
    if (text(health?.label)) {
      badges.push(
        html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
          tone=${health.tone || 'neutral'}
          label=${text(health.label)}
          size="sm"
        ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
      );
    }
    if (typeof widget.active === 'boolean') {
      badges.push(
        html`<x-2350307-dashboar-dashboard-boilerplate-status-badge
          tone="neutral"
          label=${widget.active ? i18n.getMessage('Active') : i18n.getMessage('Inactive')}
          size="sm"
        ></x-2350307-dashboar-dashboard-boilerplate-status-badge>`
      );
    }
    return badges;
  }

  _renderSuggestion(suggestion) {
    if (!text(suggestion?.text)) return nothing;
    // eslint-disable-next-line @servicenow/aiux-a11y/error-message-has-live-region -- packaged aiux-alert-message provides role="alert"
    return html`<aiux-alert-message
      class="alert"
      type=${ALERT_TYPE[suggestion.tone] ?? 'info'}
      alert-title=${i18n.getMessage('Suggested action')}
      message=${text(suggestion.text)}
      icon="ai-sparkle"
    ></aiux-alert-message>`;
  }

  _renderFunnel(lifecycle, label) {
    if (lifecycle.length === 0) {
      return html`<p class="empty">${i18n.getMessage('No signals in this period.')}</p>`;
    }
    return html`<x-2350307-dashboar-dashboard-boilerplate-funnel-chart
      .steps=${lifecycle}
      format="integer"
      layout="stacked"
      label=${label}
    ></x-2350307-dashboar-dashboard-boilerplate-funnel-chart>`;
  }

  _renderRank(bins, label) {
    if (bins.length === 0) {
      return html`<p class="empty">${i18n.getMessage('No rank data yet.')}</p>`;
    }
    return html`<x-2350307-dashboar-dashboard-boilerplate-histogram
      .bins=${bins}
      format="percent"
      height="96"
      tone="series-1"
      label=${label}
    ></x-2350307-dashboar-dashboard-boilerplate-histogram>`;
  }

  _renderEngagement(items) {
    if (items.length === 0) {
      return html`<p class="empty">${i18n.getMessage('No engagement in this period.')}</p>`;
    }
    return html`<x-2350307-dashboar-dashboard-boilerplate-bar-list
      .items=${items}
      format="percent"
      label=${i18n.getMessage('How users engaged')}
    ></x-2350307-dashboar-dashboard-boilerplate-bar-list>`;
  }

  // The edit link only renders for a safe href; an unsafe or missing one renders nothing.
  _renderEditLink(href) {
    const safe = safeHref(href);
    if (!safe) return nothing;
    return html`<a class="btn aiux-btn aiux-btn-primary ${FOCUS_RING}" href=${safe}
      >${icon({name: 'pencil', size: 'sm'})}<span>${i18n.getMessage('Edit widget in Admin')}</span></a
    >`;
  }

  _renderFoot(widget) {
    return html`<div class="foot">
      <button type="button" class="btn aiux-btn ${FOCUS_RING}" @click=${this._close}>${i18n.getMessage('Close')}</button>
      ${this._renderEditLink(widget.editHref)}
    </div>`;
  }

  render() {
    const widget = this.widget ?? {};
    const lifecycle = list(widget.lifecycle);
    const bins = list(widget.rankBins);
    const engagement = list(widget.engagement);
    const name = this.heading;
    // Caption segments: only the values that exist are shown. They join pairwise through one
    // pattern, so translators control the separator and the order.
    const segments = [
      text(widget.key),
      text(widget.type) ? i18n.getMessage('{0} widget', [text(widget.type)]) : '',
      text(widget.source),
      text(widget.boostTier) ? i18n.getMessage('boost tier {0}', [text(widget.boostTier)]) : ''
    ].filter(Boolean);
    const caption =
      segments.length > 0 ? segments.reduce((joined, segment) => i18n.getMessage('{0} · {1}', [joined, segment])) : '';
    const breadcrumbs = [{label: i18n.getMessage('Leaderboard'), id: 'leaderboard'}, {label: i18n.getMessage('Widget')}];
    return html`<section class="wd" aria-label=${this.hideHeading && name ? name : nothing}>
      <div class="head">
        <x-2350307-dashboar-dashboard-boilerplate-breadcrumbs
          .items=${breadcrumbs}
          @dbp-breadcrumbs:select=${(event) => {
            event.stopPropagation();
            this._close();
          }}
        ></x-2350307-dashboar-dashboard-boilerplate-breadcrumbs>
        ${name && !this.hideHeading ? html`<h2 class="title">${name}</h2>` : nothing}
        ${caption ? html`<p class="caption">${caption}</p>` : nothing}
        <div class="badges">${this._renderHealth(widget)}</div>
      </div>
      ${this._renderSuggestion(widget.suggestion)}
      <section class="section">
        <h3 class="h3">${i18n.getMessage('Lifecycle funnel')}</h3>
        ${this._renderFunnel(lifecycle, i18n.getMessage('Lifecycle funnel'))}
      </section>
      <section class="section">
        <div class="section-head">
          <h3 class="h3">${i18n.getMessage('Rank when shown')}</h3>
          <span class="section-caption">${i18n.getMessage('avg {0}', [text(widget.rankAvgText) || '—'])}</span>
        </div>
        ${this._renderRank(bins, i18n.getMessage('Rank when shown'))}
      </section>
      <section class="section">
        <h3 class="h3">${i18n.getMessage('How users engaged')}</h3>
        ${this._renderEngagement(engagement)}
      </section>
      ${this.externalActions ? nothing : this._renderFoot(widget)}
    </section>`;
  }
}
