const R = window.React;
export const Fragment = R.Fragment;
export function jsx(t, p, k) { const { children, ...r } = p || {}; return R.createElement(t, k === undefined ? r : { ...r, key: k }, children); }
export function jsxs(t, p, k) { return jsx(t, p, k); }
