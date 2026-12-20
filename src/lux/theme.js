export const AppTheme = {
  primary_color: '#032D42',
  neutral_colors: {
    use_hex_value: true,
    hex_value: '#F8F7F4'
  },
  shape: {
    selector_radius: '0.75rem',
    field_radius: '0.5rem',
    boxes_radius: '1rem',
    border_width: '1px'
  },
  // The generated dark primary stays near #032D42, which is unreadable on
  // the dark surface (about 1.3:1). Use the design's dark palette
  // (docs/design/canvas/lux.css, [data-theme="dark"]) for primary instead.
  token_overrides: {
    dark: {
      '--color-primary': '#8CCBE6',
      '--color-primary-hover': '#A6D7EC',
      '--color-primary-active': '#BFE2F1',
      '--color-primary-content': '#06222F'
    }
  }
};
