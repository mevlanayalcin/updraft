const dock = pluginSystem.findInterface(Editor.Dock.IDockManager);
const p: any = dock.panels.filter((x: IPanelPlugin) => x.id === "Snap.Plugin.Gui.PreviewPanel")[0];
const g: any = globalThis;
if (g.__dolly) { try { g.__dolly.disconnect(); } catch (e) {} }
g.__dollyCount = 0;
g.__dolly = p.onMessage.connect((raw: any) => {
  const d = raw && raw.data !== undefined && raw.pose === undefined ? raw.data : raw;
  if (!d || !d.pose) return;
  const a: number[] = d.pose, m = p.pose;
  m.column0 = new vec4(a[0], a[1], a[2], 0); m.column1 = new vec4(a[3], a[4], a[5], 0); m.column2 = new vec4(a[6], a[7], a[8], 0); m.column3 = new vec4(a[9], a[10], a[11], 1);
  p.pose = m; g.__dollyCount++;
});
return JSON.stringify({connected: !!g.__dolly});
