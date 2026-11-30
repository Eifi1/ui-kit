import { useLayoutEffect, useRef, useState } from "react";
import { CircleUserRound } from "lucide-react";
import { Button } from "../components/button";
import { buttonLook } from "../components/button-look";
import { Tooltip } from "../components/tooltip";
import { cn } from "../lib/cn";
import type { KitLinkComponent } from "../i18n/kit-labels";

export interface TopBarSignInProps {
  /** The words, in the app's language: the button's text where it fits, and its name
   *  (and tooltip) where only the icon does. */
  label: string;
  /** Where signing in happens — a link (`<Button href>`: the provider's router link, or
   *  `renderLink`). Without it the control is a button and `onClick` is the action. */
  href?: string;
  /** The action without `href`; with it, called on the link's click as well. */
  onClick?: () => void;
  /** The in-app router link for this one link. Default: the provider's `linkComponent`. */
  renderLink?: KitLinkComponent;
  /** On the box the bar's row sees. */
  className?: string;
}

/** A TopBarNav folds into one menu button — `TOPBAR_TRIGGER_CLASS`'s `size-9` — which is
 *  all of the room it needs while the sign-in keeps its words. */
const FOLDED_NAV_REM = 2.25;

const px = (value: string) => Number.parseFloat(value) || 0;

/**
 * The room the bar leaves for the sign-in, in px, or `null` while unmeasured: the bar's
 * inner width less its gaps, the brand's content (its `scrollWidth`: a squeezed brand
 * still needs its mark), a nav at its folded size, and the actions without the sign-in.
 * None of it depends on whether the sign-in shows its words or its icon, so the answer
 * cannot flip back and forth.
 */
function roomFor(bar: HTMLElement, own: HTMLElement): number | null {
  const style = getComputedStyle(bar);
  const inner = bar.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
  if (inner <= 0) return null;
  const parts = Array.from(bar.children).filter((part): part is HTMLElement => part instanceof HTMLElement);
  let used = px(style.columnGap) * Math.max(0, parts.length - 1);
  for (const part of parts) {
    if (part.contains(own)) {
      used += part.getBoundingClientRect().width - own.getBoundingClientRect().width;
    } else if (part.getAttribute("data-top-bar-part") === "nav") {
      used += FOLDED_NAV_REM * px(getComputedStyle(document.documentElement).fontSize);
    } else {
      used += part.scrollWidth;
    }
  }
  return inner - used;
}

/**
 * The signed-out "Sign in" of the top bar — {@link TopBarActions}' `signIn` slot (0.66.3).
 *
 * Its words where they fit, and an icon with the words as its name and tooltip where
 * they do not: a person in a circle, what the spot shows once signed in (0.66.4; an arrow
 * into a door in 0.66.3). Kurvenschmiede in Hungarian at 360 px and Extra large: search,
 * theme, language and a text "Bejelentkezés" reached 385 px, and every page scrolled
 * sideways.
 * The bar's row neither shrinks nor wraps, and a breakpoint cannot tell "Sign in" from
 * "Bejelentkezés"; so the room is MEASURED, as {@link TopBarNav}'s is: a hidden copy of the
 * text button against what the brand, a folded nav and the other actions leave of the bar
 * (`roomFor`). A nav folds before the sign-in loses its words — on a signed-out bar the
 * way in is the bar's job.
 *
 * Inside a {@link TopBar} only: elsewhere there is no bar to measure, and it keeps its
 * words.
 *
 * ```tsx
 * <TopBarActions … signIn={<TopBarSignIn href="/login" label={t("auth.sign_in")} />} />
 * ```
 */
export function TopBarSignIn({ label, href, onClick, renderLink, className }: TopBarSignInProps) {
  const ownRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);

  useLayoutEffect(() => {
    const own = ownRef.current;
    const text = textRef.current;
    const bar = own?.closest<HTMLElement>("[data-top-bar]");
    if (!own || !text || !bar) return;
    const decide = () => {
      const room = roomFor(bar, own);
      const need = text.getBoundingClientRect().width;
      // Unmeasured (no layout yet, display: none): keep the last answer.
      if (room === null || need <= 0) return;
      setFits(need <= room + 0.5);
    };
    decide();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(decide);
    observer.observe(bar);
    observer.observe(text);
    for (const part of Array.from(bar.children)) observer.observe(part);
    return () => observer.disconnect();
  }, []);

  const name = fits ? undefined : label;
  // The person in a circle, not an arrow into a door (0.66.4, Marcel): no icon is
  // universal for "sign in", but a person is the one a header's account spot commonly
  // shows, and it is what this spot shows once signed in (the avatar).
  const body = fits ? label : <CircleUserRound aria-hidden className="size-4" />;
  const control =
    href !== undefined ? (
      <Button href={href} renderLink={renderLink} onClick={onClick} variant="secondary" size="sm" aria-label={name}>
        {body}
      </Button>
    ) : (
      <Button type="button" onClick={onClick} variant="secondary" size="sm" aria-label={name}>
        {body}
      </Button>
    );

  return (
    <span
      ref={ownRef}
      data-top-bar-sign-in={fits ? "text" : "icon"}
      className={cn("relative flex shrink-0 items-center", className)}
    >
      {/* The text button as it would be drawn, never seen: its width against the room is
          the whole decision. Clipped to nothing, so it widens no scroll area. */}
      <span aria-hidden className="pointer-events-none invisible absolute end-0 top-0 h-0 w-0 overflow-hidden">
        <span ref={textRef} className={cn(buttonLook("secondary", "sm", false, "default"), "w-max")}>
          {label}
        </span>
      </span>
      {fits ? (
        control
      ) : (
        // In a fragment, as TopBarNav's menu button: the bubble is not a description
        // repeating the name.
        <Tooltip label={label} portal>
          <>{control}</>
        </Tooltip>
      )}
    </span>
  );
}
