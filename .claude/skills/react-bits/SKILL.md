---
name: react-bits
description: Add animated React components from React Bits (reactbits.dev) to this app: text animations, cursor and hover effects, animated backgrounds, galleries, menus, cards and micro-interactions. Use when the user mentions React Bits or reactbits.dev, or asks for an animated/eye-catching UI element (animated heading, text reveal, fancy background, cursor effect, animated card, carousel, dock, counter) that a React Bits component covers.
---

# React Bits

React Bits (https://reactbits.dev) is a free library of animated React components. Each one installs as source code you own (no runtime package), through the shadcn CLI or by copying files by hand.

## Install a component

This project already has `components.json` (shadcn, TypeScript, Tailwind v4), so use the CLI:

```bash
npx shadcn@latest add @react-bits/<Name>-TS-TW
```

- `<Name>` is the PascalCase install name from `references/components.md` (e.g. `SplitText`, `BlurText`, `Aurora`, `Dock`).
- The suffix picks the variant: `JS` or `TS`, then `CSS` or `TW`. **Always use `-TS-TW` here** (TypeScript + Tailwind). Fall back to `-TS-CSS` only if a component has no Tailwind variant.
- If the `@react-bits` namespace is not recognised, use the direct URL instead: `npx shadcn@latest add https://reactbits.dev/r/<Name>-TS-TW.json`.
- The CLI writes files to `src/components/<Name>/<Name>.tsx` (per the `components` alias) and installs the npm dependencies it lists (often `gsap`, `@gsap/react`, `motion`, `three`, `ogl`, `matter-js`).
- The repo has both `package-lock.json` and `bun.lock`; after the CLI runs, make sure both lockfiles stay in sync (run `bun install` too if the CLI used npm), since Lovable builds from them.

### In a restricted-network cloud session

Seen in practice when ui.shadcn.com is not reachable:
- The `@react-bits/...` namespace fails (the CLI looks it up on ui.shadcn.com).
- Even with direct URLs, the CLI installs the npm dependencies, then fails fetching `ui.shadcn.com/r/colors/<base>.json` **before writing the component files**.

What works: run the CLI with direct URLs once to add the dependencies (or add them yourself with `bun add`), then write each file from the registry JSON:

```bash
curl -sS https://reactbits.dev/r/<Name>-TS-TW.json -o /tmp/<Name>.json
python3 -c "import json,os,sys; j=json.load(open(sys.argv[1])); [ (os.makedirs(os.path.dirname('src/components/'+f['path']),exist_ok=True), open('src/components/'+f['path'],'w').write(f['content'])) for f in j['files'] ]" /tmp/<Name>.json
```

Then `git diff package.json` to check what changed, and keep the lockfile the repo uses (`bun.lock` here) in sync.

By hand (if the CLI cannot run): open the component's page on reactbits.dev, Code tab, choose TS + Tailwind, copy the files and install the listed dependencies. The raw registry item at `https://reactbits.dev/r/<Name>-TS-TW.json` holds the file contents and dependency list.

## After installing

- The vendored code is written for loose TypeScript settings. In projects with `exactOptionalPropertyTypes` / `noUncheckedIndexedAccess` it shows `tsc` errors even though `vite build` passes. Leave upstream files as they are rather than rewriting them.
- Components whose root is a `<p>` (BlurText, for example) can't go inside an `<h1>`: put a visually hidden `<h1>` next to an `aria-hidden` animated version.
- Look at the result in a real browser (Playwright screenshot) before calling it done.

## Use it

```tsx
import SplitText from "@/components/SplitText/SplitText";

<SplitText text="Find a nanny you trust" tag="h1" className="text-5xl font-bold" />
```

Check the generated file for the exported props interface before using it; the reactbits.dev page for the component shows a live demo and a props table.

## Rules for this project

- This is a TanStack Start app with SSR. Components touching `window`, canvas, WebGL (`three`, `ogl`) or GSAP must run client-side only: render them after mount (e.g. a `useEffect`-set `mounted` flag, or a lazy import) so server rendering does not crash.
- Heavy WebGL backgrounds (Hyperspeed, Galaxy, LiquidEther, Ballpit, etc.) cost battery and bundle size: use them sparingly, mainly on landing/hero sections, and respect `prefers-reduced-motion` where practical.
- Match colours to the theme tokens in `src/styles.css` (pass CSS variables or Tailwind classes via props) rather than leaving the demo colours.
- Keep edits small and the app building: the branch syncs to Lovable.

## Picking a component

See `references/components.md` for all components by category (Text Animations, Animations, Components, Backgrounds, Micro Interactions) with install names, demo links, dependencies and one-line descriptions. Grep it by keyword (e.g. `grep -i carousel`).
