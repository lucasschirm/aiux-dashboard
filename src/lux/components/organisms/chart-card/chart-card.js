import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {emit} from '../../shared/events.js';
import '../../molecules/section-card/section-card.js';
import '../../molecules/segmented-control/segmented-control.js';
import '../../molecules/chart-legend/chart-legend.js';

/**
 * A titled card that shows one data region either as a chart or as its table.
 * The header holds a Chart / Table switch; the chart and table are slotted
 * (`chart`, `table`) and only the active one is shown. The legend (optional)
 * sits above the chart. Loading, empty and error states replace both slots
 * through section-card. The component keeps its own view after a switch and
 * emits the new view; a host can also set `view` to change it.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-chart-card')
export default class ChartCard extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Heading text of the card')})
  heading = '';

  @property({type: String, description: i18n.getMessage('Short line under the heading')})
  description = '';

  @property({type: String, description: i18n.getMessage('Initial view: chart or table')})
  view = 'chart';

  @property({type: Object, attribute: 'view-labels', description: i18n.getMessage('Labels of the view switch as {chart, table}; null uses Chart and Table')})
  viewLabels = null;

  @property({type: String, description: i18n.getMessage('Data state: ready, loading, empty, error, stale, partial, preparing or no-access')})
  state = 'ready';

  @property({type: Array, description: i18n.getMessage('Legend entries as {label, color?, valueText?, dashed?}; empty shows no legend')})
  legend = [];

  @property({type: String, attribute: 'state-message', description: i18n.getMessage('Message shown with a stale or error state')})
  stateMessage = '';

  @state() _current = 'chart';

  static styles = css`
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }

    /* The switch sits in a flex header: it keeps its content width. */
    x-2350307-dashboar-dashboard-boilerplate-segmented-control {
      flex: none;
    }

    .panel[hidden] {
      display: none;
    }

    .panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
  `;

  willUpdate(changed) {
    if (changed.has('view')) {
      this._current = this.view === 'table' ? 'table' : 'chart';
    }
  }

  _onViewChange(event) {
    const next = event.detail?.value === 'table' ? 'table' : 'chart';
    if (next === this._current) return;
    this._current = next;
    emit(this, 'dbp-chart-card:view-change', {view: next});
  }

  render() {
    const labels = {
      chart: this.viewLabels?.chart || i18n.getMessage('Chart'),
      table: this.viewLabels?.table || i18n.getMessage('Table')
    };
    const options = [
      {value: 'chart', label: labels.chart},
      {value: 'table', label: labels.table}
    ];
    const legend = Array.isArray(this.legend) ? this.legend : [];
    const chartShown = this._current === 'chart';

    return html`<x-2350307-dashboar-dashboard-boilerplate-section-card
      .heading=${this.heading}
      .description=${this.description}
      .state=${this.state}
      .stateMessage=${this.stateMessage}
    >
      <x-2350307-dashboar-dashboard-boilerplate-segmented-control
        slot="actions"
        look="box"
        size="sm"
        label=${i18n.getMessage('Chart or table')}
        .options=${options}
        .value=${this._current}
        @dbp-segmented-control:change=${this._onViewChange}
      ></x-2350307-dashboar-dashboard-boilerplate-segmented-control>
      <div class="panel" ?hidden=${!chartShown}>
        ${chartShown && legend.length
          ? html`<x-2350307-dashboar-dashboard-boilerplate-chart-legend
              .items=${legend}
              layout="inline"
              label=${i18n.getMessage('Series')}
            ></x-2350307-dashboar-dashboard-boilerplate-chart-legend>`
          : nothing}
        <slot name="chart"></slot>
      </div>
      <div class="panel" ?hidden=${chartShown}>
        <slot name="table"></slot>
      </div>
      <slot name="footer" slot="footer"></slot>
    </x-2350307-dashboar-dashboard-boilerplate-section-card>`;
  }
}
