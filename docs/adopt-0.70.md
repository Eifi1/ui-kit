# Adopting `@eifi1/ui-kit` 0.70

ui-kit 0.70 lifts AppShell's sidebar out as a part of its own, for Staunlabor (Marcel, 2026-12-05: Staunlabor gets a
sidebar with a "Themen" group). AppShell does not fit a site like Staunlabor's: the shell's content area is its own
scroll container (`h-dvh`, `overflow-hidden`) where the site scrolls the window, its sidebar sticks under the kit's
`h-12` TopBar where the site's header is its own (56 px, growing with the text size), and its phone bar would collide
with the site's exhibit bar. Rule (Marcel): a part comes into the kit once a second app is likely to need it; any app
whose page scrolls the window and wants a sidebar does.

## Must change (breaking)

Nothing is removed or renamed. AppShell renders its sidebar through the new `SideNav`; its props and markup stay
the same.

**Must change:** only an app that builds its own full `UiKitLabels`, or an `AppLanguages` by hand (a test double in
place of `createAppLanguages`) whose `kitLabels(code)` returns one: it adds the three new `appShell` keys
(`navigation`, `openNavigation`, `closeNavigation`, below). None of the four apps does; the catalogues the kit ships
have them.

## Behaviour changes (no edit needed)

- **AppShell's sidebar is `100dvh` tall less the top bar, where it was `100vh`.** On a tablet whose browser shows a
  toolbar, `100vh` is the height with the toolbar hidden, so the sidebar ran past the shell (which is `h-dvh`) and
  the collapse toggle at its bottom sat under the toolbar. Desktop browsers have no difference between the two.

- **The collapsed sidebar's links have a name (Kurvenschmiede).** Icon-only, an entry's link held a glyph and no text,
  and its tooltip was not tied to it, so a screen reader announced "link" and nothing more; the entry's label (with its
  `count`, "Exhibits (42)") is now its `aria-label` while collapsed. A test that finds a collapsed entry by role and
  name now finds it.

## New

### `SideNav` (Staunlabor)

AppShell's sidebar on its own, from `@eifi1/ui-kit/shell` and the barrel. It takes the same `AppShellNavItem[]` and
draws them the same way: icon and label, a group's `items` as a flyout or (`subNav="inline"`) a list under the entry
that opens while the reader is in the group, one group open at a time; `footerItems` (`AppShellSidebarFooterItem[]`)
at the bottom, and a toggle that collapses it to icons with tooltips, never at Large and Extra large.

- `from: "md" | "lg"` (default `"md"`): where it shows. Below it, it is `display: none`. Both follow the text size,
  like every kit breakpoint.
- `stickyTop` (default `"3rem"`): the header's height as any CSS length, `"var(--site-header-h, 3.5rem)"` included.
  The sidebar sticks that far down, is that much shorter than the screen and scrolls its own entries while the window
  scrolls the page. `false` stretches it to its row instead (an embedded AppShell).
- `collapseStorageKey: string | null` (required): where the collapsed state is kept, `"1"` / `"0"`. A key the app
  names is a key it lists on its privacy page; "Reset this device's settings" unfolds the sidebar. `null` keeps it for
  the page's life.
- `footer`, `renderLink`, `collapseLabel`, `expandLabel`, `toggleGroupLabel` as on AppShell.

### `NavDrawer` and `NavDrawerButton` (Staunlabor)

Below `from`, the same entries from the start edge (the left; the right in RTL), over a scrim. A modal dialog named
by its heading (`appShell.navigation`, "Navigation"): focus stays inside and goes back to the button, the page does
not scroll under it. The ✕, the scrim, Escape and Back close it with a slide; a followed link (an entry, a footer
entry, a link in `children` that changes the page) closes it at once, and so does the window reaching `from`. Every
group lists its pages underneath, with no toggle, so a page is one tap away (`groups="open"`, the default);
`groups="accordion"` is the sidebar's inline style instead, the current group open and the others folded, for a nav
whose groups together are too long to list. `children` is the app's own section under the entries: on a phone, the
language and light / dark.

`NavDrawerButton` is the header's menu glyph ("Open navigation", `appShell.openNavigation`), `aria-expanded` from
`open`, and gone from `from` up. Pass the drawer's `id` as `aria-controls`:

```tsx
const [open, setOpen] = useState(false);
<NavDrawerButton from="lg" open={open} aria-controls="site-nav" onClick={() => setOpen(true)} />
<NavDrawer id="site-nav" from="lg" open={open} onClose={() => setOpen(false)} nav={nav} footerItems={footer}>
  <LanguageMenu … /> <ThemeToggle … />
</NavDrawer>
```

Three new labels in `appShell`: `navigation`, `openNavigation`, `closeNavigation`, in every catalogue the kit ships.

### Entries with a query, `isActive` and `count` (Staunlabor)

On `AppShellNavItem` and `AppShellSubItem`, so in SideNav, NavDrawer and AppShell alike:

- **`to` with a query** (`/exhibits?topic=light`) is the current page when the path matches and every parameter the
  query names has that value; the page's other parameters (a sort, a page) do not count. Before 0.70 the query was
  ignored and every topic was current on `/exhibits`, or none was.
- **`isActive?: (location: { pathname, search: URLSearchParams }) => boolean`** decides in place of the match on `to`:
  for an entry the path alone cannot tell. The plain list beside its topics says it is current only without one:
  `isActive: ({ pathname, search }) => pathname === "/exhibits" && !search.has("topic")`. Its answer sets the
  highlight and `aria-current`, and opens the group.
- **`count?: number | null`**: a number after the label in the sidebar, its flyout, the drawer and the phone's sheets
  (the link's name reads "Light 12"); in the collapsed sidebar it joins the tooltip ("Light (12)"). The phone bar and
  its page row leave it out.
- `navTargetMatches(entry, location)` is the rule itself, exported for an app that marks something else by it.

An entry without a query and without `isActive` is matched exactly as before (react-router's `NavLink`).

## Per app

- **Staunlabor:** the sidebar from `lg` up and the drawer below it, as asked. Exhibits with `count` and the
  `isActive` above; "Themen" `to: "/topics"` with its 13 topics as `items` (`to: "/exhibits?topic=…"`, `count`);
  "Zufälliges Exponat" as a `footerItems` entry; `stickyTop: "var(--site-header-h, 3.5rem)"`; the collapse key on
  the privacy page. Language and light / dark go in the drawer's `children` on a phone.
- **Kurvenschmiede, keksdose, kastlan:** nothing to change. They use AppShell, which draws its sidebar through
  SideNav now and behaves as before; `count`, `isActive` and a query in `to` are there if a nav wants them.
