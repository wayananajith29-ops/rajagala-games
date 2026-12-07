const paths = {
 home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7', games:'M6 7h12a4 4 0 0 1 4 3l1 5a3 3 0 0 1-5 3l-3-3H9l-3 3a3 3 0 0 1-5-3l1-5a4 4 0 0 1 4-3Z M6 10v5m-2.5-2.5h5m8.5-1.5h.1m2 3h.1', trophy:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 3v5m-5 1h10', medal:'M8 3l4 6 4-6h4l-5 8m-6 0L4 3h4m4 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z M12 13v4m-2-2h4', user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 7 0 0 1 16 0', settings:'M10 2h4l1 3 3 1 3 1v4l-2 2v3l1 2-3 3-3-1-2 2-3-1-2-2-3 1-2-4 2-2v-3L2 9l2-4 3 1 2-1z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', play:'m8 5 12 7-12 7Z', star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z', heart:'M20 5a5 5 0 0 0-8 2 5 5 0 0 0-8-2c-4 4 2 10 8 15 6-5 12-11 8-15Z', clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l4 2', bars:'M5 20v-5m5 5v-8m5 8V9m5 11V4', pin:'M12 21c3-4 7-8 7-12A7 7 0 0 0 5 9c0 4 4 8 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', compass:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4 5-2 6-6 2 2-6Z', leaf:'M20 4C9 3 4 7 5 14s15 6 15-10ZM3 21 15 10', wifi:'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.1', pause:'M8 5v14m8-14v14', restart:'M4 11a8 8 0 1 1 1 6M4 4v7h7', sound:'M3 9h4l5-4v14l-5-4H3z m13-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16', fullscreen:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5', exit:'M10 4H4v16h6m4-12 4 4-4 4m-6-4h11', lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z M12 14v3',
 lotus:'M12 3c5 4 6 9 0 15C6 12 7 7 12 3ZM3 9c0 7 3 10 9 9 6 1 9-2 9-9-5 0-8 4-9 9-1-5-4-9-9-9Z M8 21h8',
 pond:'M3 10c0-6 18-6 18 0v5c0 6-18 6-18 0Zm0 0c0 5 18 5 18 0M7 10q5-3 10 0',
 pot:'M8 3h8l-1 4c0 3 5 4 5 9 0 6-16 6-16 0 0-5 5-6 5-9Zm-3 11q7 3 14 0M8 7h8',
 carving:'M4 20h16v-4H4z m2-4v-4h12v4m-10-4V8h8v4m-5-4V4h2v4', slab:'M5 3h13l2 4v14H5l-2-5V6z M7 8h9m-9 4h9m-9 4h6',
 tool:'M5 21 15 6m-5 2 5-6 5 3-5 6z',
 mark0:'m3 20 9-15 9 15M7 14h10',mark1:'M5 5v14h14V5m-7-1v15',mark2:'M4 18c0-13 16-16 16-4 0 8-12 8-12 2V6',mark3:'M3 7q9 17 18 0m-9 8v6',mark4:'M3 12q9-12 18 0-9 12-18 0Zm9-5v10',mark5:'M5 20V4l14 16V4',
 check:'m4 12 5 5L20 6', cross:'m6 6 12 12M18 6 6 18', sparkle:'M12 2v20M2 12h20m-17-7 14 14m0-14L5 19'
};
export const icon = (name) => '<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (paths[name] || paths.star) + '"/></svg></span>';
export const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function node(tag, classes, text) {
  const el = document.createElement(tag);
  if (classes) el.className = classes;
  if (text !== undefined) el.textContent = text;
  return el;
}
export function button(label, action, classes = 'control-button') {
  const el = node('button', classes, label);
  el.type = 'button';
  if (action) el.addEventListener('click', action);
  return el;
}
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const rand = (min,max,rng=Math.random) => Math.floor(min + rng() * (max - min + 1));
export function shuffle(items, rng = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = rand(0,i,rng);
    [result[i],result[j]] = [result[j],result[i]];
  }
  return result;
}
export function seeded(seed) {
  return () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
}
export const ordinal = n => n.toLocaleString();
export const dateKey = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
