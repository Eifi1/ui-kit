// The words of ./legal's `LegalLinks`, apart from the legal pages' text: the link row is in
// every app's shell, and reading the whole `legal` namespace for its name and five links
// brought every legal page's English into the apps' first load, 9.2 kB (refactor audit
// 2026-12-08, I18N-3). `DEFAULT_LEGAL_LABELS` spreads it. Internal: not in the barrel.

import type { LegalLabels } from "./legal";

export const DEFAULT_LEGAL_LINKS_LABELS: Pick<LegalLabels, "navLabel" | "links"> = {
  navLabel: "Legal",
  links: {
    impressum: "Imprint",
    privacy: "Privacy Policy",
    terms: "Terms",
    security: "Security",
    accessibility: "Accessibility",
  },
};
