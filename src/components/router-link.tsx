import { Link } from "react-router";

import type { KitLinkComponent } from "../i18n/kit-labels";

/**
 * react-router's `<Link>` as the kit's link — hand it to the provider ONCE:
 * `<UiKitProvider linkComponent={routerLink}>`, and every kit link (TextLink, a Button with
 * `href`, a ListItem that navigates, Breadcrumbs, StatTile…) goes through the router
 * (kit round A, A13). All four apps had written this same line themselves (keksdose's
 * `RouterLink`, kastlan's, Kurvenschmiede's and Staunlabor's `routerLink`).
 *
 * `to` is the kit's `href`, and every other prop passes as it is — `replace` included, which
 * react-router's `<Link>` takes as its own (see `KitLinkProps.replace`).
 *
 * Not the provider's default: outside a Router, and under a test's `vi.mock("react-router")`
 * that leaves `Link` out, a router link throws, and the kit's links work there as plain
 * anchors. Hand it to the test harness's provider too (Kurvenschmiede's harness mounted
 * none, so a click on a kit link asked jsdom to load another document).
 */
export const routerLink: KitLinkComponent = ({ href, ...props }) => <Link to={href} {...props} />;
