import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { compile } from "tailwindcss";
import ts from "typescript";
import type { Page } from "@playwright/test";

const nodeRequire = createRequire(path.resolve("package.json"));

/** Mount the real client component without adding an application/test route.
 * The fixture uses installed React production modules and the real Tailwind CSS.
 * It does not execute Next.js or alter its production build/security behaviour.
 */
async function buildFixture() {
  const files: Record<string, string> = {
    studio: "src/components/BusTimingStudio.tsx",
    loader: "src/components/BusTimingStudioLoader.tsx",
    model: "src/components/bus-timing/model.ts",
    simulation: "src/components/bus-timing/simulation.ts",
    waveform: "src/components/bus-timing/Waveform.tsx",
    faults: "src/components/bus-timing/faults.ts",
    firmware: "src/components/bus-timing/firmware.ts",
    firmwarePanel: "src/components/bus-timing/FirmwarePanel.tsx",
    diagnostics: "src/components/bus-timing/DiagnosticInspector.tsx",
    copyButton: "src/components/CopyButton.tsx",
    button: "src/components/Button.tsx",
  };
  const sources: Record<string, string> = {};
  const candidates: string[] = [];
  for (const [id, file] of Object.entries(files)) {
    const source = await readFile(file, "utf8");
    candidates.push(...source.split(/[\s"'`]+/));
    sources[id] = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } }).outputText;
  }
  const reactRoot = path.dirname(nodeRequire.resolve("react"));
  const domRoot = path.dirname(nodeRequire.resolve("react-dom"));
  const domRequire = createRequire(nodeRequire.resolve("react-dom/client"));
  const modules = {
    react: path.join(reactRoot, "cjs/react.production.js"),
    "react/jsx-runtime": path.join(reactRoot, "cjs/react-jsx-runtime.production.js"),
    "react-dom": path.join(domRoot, "cjs/react-dom.production.js"),
    "react-dom/client": path.join(domRoot, "cjs/react-dom-client.production.js"),
    scheduler: path.join(path.dirname(domRequire.resolve("scheduler")), "cjs/scheduler.production.js"),
  };
  for (const [id, file] of Object.entries(modules)) sources[id] = await readFile(file, "utf8");
  sources.presets = `module.exports = ${await readFile("content/bus-timing-presets.json", "utf8")};`;
  // Button's link branch is unused. Fail explicitly if a test renders it.
  sources["next/link"] = 'module.exports = function () { throw new Error("Unexpected Next Link in isolated bus fixture"); };';
  // Exercise the loader with React's asynchronous boundary; Next's runtime and
  // its security checks are deliberately outside this isolated component test.
  sources["next/dynamic"] = `const React = require('react');
    module.exports = (load, options) => {
      const Component = React.lazy(() => load().then(component => ({ default: component })));
      return props => React.createElement(React.Suspense,
        { fallback: React.createElement(options.loading) }, React.createElement(Component, props));
    };`;
  const aliases = {
    "./bus-timing/model": "model", "./model": "model", "./bus-timing/simulation": "simulation", "./simulation": "simulation",
    "./bus-timing/Waveform": "waveform", "../Button": "button", "./Button": "button", "@/content/bus-timing-presets.json": "presets",
    "./bus-timing/faults": "faults", "./faults": "faults", "./firmware": "firmware", "../CopyButton": "copyButton",
    "./bus-timing/FirmwarePanel": "firmwarePanel", "./bus-timing/DiagnosticInspector": "diagnostics",
    "./BusTimingStudio": "studio",
  };
  const script = `(() => {
    const sources = ${JSON.stringify(sources)}, aliases = ${JSON.stringify(aliases)}, cache = {};
    function require(name) {
      const id = aliases[name] || name;
      if (cache[id]) return cache[id].exports;
      if (!sources[id]) throw new Error('Missing fixture module: ' + id);
      const module = { exports: {} }; cache[id] = module;
      new Function('require', 'module', 'exports', sources[id])(require, module, module.exports);
      return module.exports;
    }
    const deferred = document.getElementById('fixture').dataset.deferred === 'true';
    const Component = deferred ? require('loader').BusTimingStudioLoader : require('studio').BusTimingStudio;
    require('react-dom/client').createRoot(document.getElementById('fixture')).render(require('react').createElement(Component));
  })();`;
  const css = await compile(await readFile("src/app/globals.css", "utf8"), {
    base: path.resolve("src/app"),
    loadStylesheet: async (id, base) => {
      let file: string;
      if (id === "tailwindcss") {
        file = path.resolve(path.dirname(nodeRequire.resolve("tailwindcss")), "../index.css");
      } else if (id === "tw-animate-css") {
        file = path.resolve("node_modules/tw-animate-css/dist/tw-animate.css");
      } else {
        file = path.resolve(base, id);
      }
      try {
        const content = await readFile(file, "utf8");
        return { path: file, base: path.dirname(file), content };
      } catch {
        return { path: file, base: path.dirname(file), content: "" };
      }
    },
  });
  return { script, css: css.build(candidates) };
}

let fixture: ReturnType<typeof buildFixture> | undefined;
export async function mountBusTimingStudio(page: Page, options: { deferred?: boolean } = {}) {
  const { script, css } = await (fixture ??= buildFixture());
  await page.setContent(`<html lang="en" style="--font-dm-sans:Arial;--font-dm-serif-display:Georgia"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bus timing component fixture</title><style>${css}
    main { max-width:var(--container-max); margin-inline:auto; padding:var(--space-6); }
    </style></head><body><main><h1>Bus timing studio</h1><h2>Configuration</h2><div id="fixture" data-deferred="${Boolean(options.deferred)}"></div></main></body></html>`);
  await page.addScriptTag({ content: script });
  if (!options.deferred) await page.getByRole("img", { name: /I2C timing waveform/ }).waitFor();
}
