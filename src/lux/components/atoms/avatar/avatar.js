import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';

// Pixel size and initials font size per size token (design boards: 26/32/40).
const SIZE = {
  sm: {width: '26px', height: '26px', fontSize: '11px'},
  md: {width: '32px', height: '32px', fontSize: '12px'},
  lg: {width: '40px', height: '40px', fontSize: '14px'}
};

// Up to two initials: the first letter of the first two words, by code point
// so an astral letter is not split.
export function initialsOf(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join('');
}

/**
 * Person or entity avatar: initials from the name, or an image. The name is
 * usually shown next to the avatar, so the avatar is hidden from assistive
 * technology unless it has its own label.
 */
@customElement('x-2350307-dashboar-dashboard-boilerplate-avatar')
export default class Avatar extends AIUXElement {
  @property({type: String, description: i18n.getMessage('Person or entity name; up to two initials are shown')})
  name = '';

  @property({type: String, description: i18n.getMessage('Size: sm, md or lg')})
  size = 'md';

  @property({type: String, description: i18n.getMessage('Image URL shown instead of initials')})
  src = '';

  @property({type: String, description: i18n.getMessage('Accessible label; when set the avatar is announced as an image')})
  label = '';

  static styles = css`
    :host {
      display: inline-flex;
      flex: none;
      vertical-align: middle;
    }
    .avatar {
      display: inline-grid;
      place-items: center;
      overflow: hidden;
      border-radius: 999px;
      font-weight: 600;
      flex: none;
      background: color-mix(in oklab, var(--color-primary) 12%, var(--color-base-100));
      color: var(--color-primary);
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `;

  render() {
    const dims = SIZE[this.size] ?? SIZE.md;
    const content = this.src
      ? html`<img src=${this.src} alt="" />`
      : initialsOf(this.name);
    return html`<span
      class="avatar aiux-avatar"
      style=${styleMap(dims)}
      role=${this.label ? 'img' : nothing}
      aria-label=${this.label || nothing}
      aria-hidden=${this.label ? nothing : 'true'}
      >${content}</span
    >`;
  }
}
