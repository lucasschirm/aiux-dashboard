// Dispatches a bubbling, composed event. Names follow `dbp-<component>:<action>`.
export function emit(host, name, detail = {}) {
  return host.dispatchEvent(new CustomEvent(name, {bubbles: true, composed: true, detail}));
}
