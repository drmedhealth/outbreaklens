/**
 * Widget styles, scoped by Shadow DOM so they never leak into (or inherit from) the host page.
 * Same tokens as the main site; `:host([data-theme="dark"])` switches them.
 */
export const WIDGET_CSS = `
:host {
  --ink: 14 24 68; --muted: 84 96 140; --line: 168 178 212; --surface: 255 255 255;
  --surface-2: 242 244 251; --primary: 35 70 216; --sun: 255 201 60; --pop: 255 79 139;
  --navy: 18 32 90; --on-navy: 255 255 255;
  --l0: 226 229 240; --l1: 222 233 255; --l2: 255 217 102; --l3: 255 160 46; --l4: 232 69 126; --l5: 123 28 115;
  --i0: 84 96 140; --i1: 14 24 68; --i2: 14 24 68; --i3: 14 24 68; --i4: 14 24 68; --i5: 255 255 255;
  --s-covid: 35 70 216; --s-flu: 224 51 111; --s-rsv: 10 158 140;
  display: block; max-width: 560px; container-type: inline-size;
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: rgb(var(--ink)); line-height: 1.5; font-size: 15px;
}
:host([data-theme="dark"]) {
  --ink: 240 242 255; --muted: 160 172 214; --line: 76 94 166; --surface: 14 22 56;
  --surface-2: 21 32 76; --primary: 116 145 255; --sun: 255 204 77; --pop: 255 111 160;
  --navy: 6 10 30;
  --l0: 74 78 96; --l1: 52 70 140; --l2: 214 182 64; --l3: 255 150 30; --l4: 255 92 146; --l5: 222 132 255;
  --i0: 226 230 242; --i1: 240 242 255; --i2: 11 19 54; --i3: 11 19 54; --i4: 11 19 54; --i5: 11 19 54;
  --s-covid: 122 147 255; --s-flu: 238 95 146; --s-rsv: 23 168 151;
}
* { box-sizing: border-box; }
.card {
  background: rgb(var(--surface)); border: 2px solid rgb(var(--ink) / .9); border-radius: 22px;
  box-shadow: 4px 4px 0 0 rgb(var(--ink) / .9); overflow: hidden;
}
:host([data-theme="dark"]) .card { border-color: rgb(var(--line)); box-shadow: 4px 4px 0 0 rgb(var(--pop) / .55); }
header { background: rgb(var(--navy)); color: rgb(var(--on-navy)); padding: 14px 18px; display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.eyebrow { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: rgb(var(--sun)); }
h2 { margin: 2px 0 0; font-family: "Plus Jakarta Sans", Inter, system-ui, sans-serif; font-weight: 800; font-size: 19px; letter-spacing: -.02em; line-height: 1.15; }
.week { font-size: 12px; opacity: .8; font-family: "JetBrains Mono", ui-monospace, Menlo, monospace; }
.body { padding: 14px 18px 16px; }
ul.rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.row { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; padding: 10px 12px; background: rgb(var(--surface-2)); border-radius: 14px; }
.name { font-weight: 700; display: flex; align-items: center; gap: 8px; }
.dot { width: 9px; height: 9px; border-radius: 99px; flex: none; }
.meta { grid-column: 1 / -1; display: flex; justify-content: space-between; gap: 8px; align-items: center; font-size: 12px; color: rgb(var(--muted)); }
.badge { display: inline-flex; align-items: center; gap: 6px; border-radius: 99px; padding: 4px 10px; font-weight: 800; font-size: 12.5px; white-space: nowrap; font-family: "Plus Jakarta Sans", Inter, system-ui, sans-serif; }
.meter { display: inline-flex; align-items: flex-end; gap: 2px; }
.meter i { display: block; width: 4px; border-radius: 9px; background: currentColor; }
.meter i.off { opacity: .25; }
.lv0 { background: rgb(var(--l0)); color: rgb(var(--i0)); } .lv1 { background: rgb(var(--l1)); color: rgb(var(--i1)); }
.lv2 { background: rgb(var(--l2)); color: rgb(var(--i2)); } .lv3 { background: rgb(var(--l3)); color: rgb(var(--i3)); }
.lv4 { background: rgb(var(--l4)); color: rgb(var(--i4)); } .lv5 { background: rgb(var(--l5)); color: rgb(var(--i5)); }
svg.spark { display: block; }
svg.spark path { stroke-dasharray: 400; stroke-dashoffset: 400; animation: draw 1.2s cubic-bezier(.16,1,.3,1) forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) { svg.spark path { animation: none; stroke-dashoffset: 0; } }
.summary { margin: 14px 0 0; font-size: 14px; line-height: 1.6; }
.summary p { margin: 0 0 8px; }
ul.notes { margin: 0 0 8px; padding-left: 18px; color: rgb(var(--ink)); }
ul.notes li { margin-bottom: 4px; font-size: 13px; }
.prevent { font-size: 13px; color: rgb(var(--muted)); background: rgb(var(--surface-2)); border-radius: 12px; padding: 10px 12px; }
.ai { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: rgb(var(--muted)); margin: 0 0 4px; }
footer { border-top: 1px solid rgb(var(--line) / .35); padding: 10px 18px; font-size: 11.5px; color: rgb(var(--muted)); display: flex; flex-wrap: wrap; gap: 4px 10px; justify-content: space-between; }
a { color: rgb(var(--primary)); font-weight: 600; }
a:focus-visible { outline: 3px solid rgb(var(--primary)); outline-offset: 2px; border-radius: 4px; }
.state { padding: 18px; font-size: 14px; color: rgb(var(--muted)); }
.skeleton { height: 46px; border-radius: 14px; background: rgb(var(--ink) / .07); margin-bottom: 8px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@container (max-width: 340px) { h2 { font-size: 17px; } .row { padding: 9px 10px; } }
`;
