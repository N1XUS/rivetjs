// The cdk `Menu` behind the scheduler's on-demand import (`./menus.tsx`). A facade on purpose: a module imported
// with `import()` becomes a dynamic entry chunk of its own, which the co-load planner never groups; importing
// `../menu/index.tsx` directly split the menu out of its group on every other menu page (+1 file, +~0.56 KB br each).
export { Menu } from "../menu/index.tsx";
