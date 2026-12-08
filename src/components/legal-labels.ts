// The English words of ./legal, in a module with no component code: the English catalogue
// (src/i18n/defaults.ts) imports them without the component, so `en` loads as one chunk
// like the other languages (0.34, KS U8). ./legal re-exports them.

import type { LegalLabels } from "./legal";
import { DEFAULT_LEGAL_LINKS_LABELS } from "./legal-links-labels";

export const DEFAULT_LEGAL_LABELS: LegalLabels = {
  // The link row's own module, so the shell's `LegalLinks` takes its words without the
  // pages' (refactor audit 2026-12-08, I18N-3).
  ...DEFAULT_LEGAL_LINKS_LABELS,
  titles: {
    impressum: "Imprint",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
  },
  backHome: "Back to home",
  accept: "I accept the {terms} and the {privacy}",
  acceptWithAge: (minAge) => `I am at least ${minAge} years old and accept the {terms} and the {privacy}`,
  changeNotice: {
    terms: (date) => `Our Terms of Service change on ${date}.`,
    privacy: (date) => `Our Privacy Policy changes on ${date}.`,
    read: "Read the new text",
  },
  notice: {
    beta: "Closed beta. These texts have not been reviewed by a lawyer yet and will be before a public launch.",
    privacy:
      "Closed beta. The legal wording below has not been reviewed by a lawyer yet and will be before a public launch. The technical descriptions — what is stored, where, and who can read it — describe what the software actually does today, and are meant to be checked against it.",
  },
  translation: {
    note: (o) => `This is a translation for your convenience. The ${o.bindingLanguage} version is binding.`,
    show: (o) => `Show the ${o.bindingLanguage} version`,
  },
  updated: (date) => `Last updated: ${date}`,
  summary: {
    title: "In short",
    note: "This summary is for orientation; only the full text is binding.",
  },
  sections: {
    impressum: {
      operator: {
        title: "Operator",
        body: (o) =>
          `${o.name}\n${o.postalCode} ${o.city}\n${o.country}\n\nThe full postal address is supplied on request to anyone with a legitimate legal interest; write to the contact address below.`,
      },
      contact: {
        title: "Contact",
        body: (o) => `Email: ${o.email}`,
      },
      disclaimer: {
        title: "Liability for content and links",
        body: "This is a private, non-commercial project offered during a closed beta, without warranty. External sites we link to are the responsibility of their respective operators; we have no control over their content.",
        commercial:
          "This is a commercial service. Paid plans are sold by our reseller, which acts as the Merchant of Record: it sells the subscription in its own name, takes the payment, issues the invoice and handles VAT, and its terms of sale apply to the purchase. We take care that the content of this service is accurate, but cannot guarantee that it is complete or up to date. External sites we link to are the responsibility of their respective operators; we have no control over their content.",
      },
      // 0.63: the apps' credits for the kit's default palette (Staunlabor's wording, the
      // charts only: not every app has drawings).
      credits: {
        title: "Credits",
        body: "The colours in the charts come from “{palette}”, the categorical palette of {site}. Its eight hues were validated by anyplot.ai against deuteranopia, protanopia and tritanopia and tuned for warm paper.",
      },
    },
    privacy: {
      controller: {
        title: "Controller",
        body: (o) =>
          `The party responsible for processing personal data in this service is:\n${o.name}\n${o.postalCode} ${o.city}, ${o.country}\nEmail: ${o.email}\n\nThe full postal address is supplied on request to data subjects and supervisory authorities.`,
      },
      legal_basis: {
        title: "Legal basis",
        body: "As the operator is based in Switzerland, processing is governed by the Swiss Federal Act on Data Protection (FADP). Where the EU General Data Protection Regulation (GDPR) applies to you, we rely on the performance of a contract to provide the service (Art. 6(1)(b) GDPR) and our legitimate interest in operating and securing it (Art. 6(1)(f) GDPR).",
      },
      browser: {
        title: "What your browser stores",
        // 0.59 (keksdose's scan for absolute claims): a claim about the app, the one thing the
        // kit can vouch for, not about every script a page loads.
        lead: "The app sets no cookies and stores the following in your browser's storage:",
        tail: "None of it is used to track you. Entries waiting to be sent are sent to us as soon as they can be. All of it disappears when you clear the site's data, and signing out removes the sign-in tokens.",
        // 0.59: the pay page stores nothing; the checkout frame on Paddle's domain does. No
        // entry is named until the full sandbox check has run.
        commercial:
          "None of it is used to track you. Entries waiting to be sent are sent to us as soon as they can be. All of it disappears when you clear the site's data, and signing out removes the sign-in tokens. The payment runs in a Paddle window on Paddle's own domain; what that window stores there (such as a security cookie and settings) is governed by Paddle's privacy policy.",
        // 0.61 (Marcel 2026-11-12): keksdose's reviewed `recent_data` line, and the shared-computer flag.
        // 0.62: no closing full stop, as no app's list has one; and the flag line no longer says
        // "for as long as that session lasts": the flag sits in the tab's storage, which a browser
        // brings back with a reopened tab, while the sign-in itself is kept in page memory only.
        standardEntries: {
          recentData: (hours) =>
            `Recently loaded data, so pages also open without a connection; what is older than ${hours === 1 ? "1 hour" : `${hours} hours`} the app no longer uses and removes the next time it opens. None of it is kept when you sign in with “This is a shared computer”`,
          sharedComputer: "Whether you chose “This is a shared computer” at sign-in, kept with the tab",
          // 0.63 (auth §12.9): `@eifi1/ui-kit/accounts`' one key. "Only with the tab" holds on
          // both shared paths: the tab's storage, and page memory, where a reload signs out.
          session:
            "Your sign-in, until you sign out: the sign-in tokens and your account's details, such as your name and email address. After a sign-in with “This is a shared computer”, kept only with the tab",
        },
      },
      rights: {
        title: "Your rights",
        lead: "You have the right to access, rectification, erasure, restriction, data portability and objection.",
        tail: "If you are in Switzerland you may contact the Federal Data Protection and Information Commissioner (FDPIC); if you are in the EU you may lodge a complaint with your local supervisory authority.",
      },
      contact: {
        title: "Contact for data protection",
        body: (o) => `For any privacy request, contact: ${o.email}`,
      },
    },
    terms: {
      warranty: {
        title: "No warranty",
        body: 'The service is provided "as is" and "as available", without warranties of any kind to the extent permitted by law. As a beta it may contain errors, change, or be interrupted at any time — keep your own backups of important data.',
      },
      liability: {
        title: "Limitation of liability",
        body: "To the extent permitted by applicable law, the operator is not liable for any indirect or consequential damage arising from the use of, or inability to use, the service. Nothing here limits liability that cannot be limited by law.",
      },
      changes: {
        title: "Changes to these terms",
        body: "We may update these terms as the service evolves. We announce a material change at least 30 days before it takes effect, by email and in the app, together with the new text. If you do not agree, you can object or delete your account before that date, and you can export your data until then. If you keep using the service after that date, the changed terms apply. Changes that only benefit you, or that the law requires, apply without this notice and cannot be objected to. If you object to a change, we may end your account on the date it takes effect.",
        commercial:
          "We may update these terms as the service evolves. We announce a material change at least 30 days before it takes effect, by email and in the app, together with the new text. If you do not agree, you can object or delete your account before that date, and you can export your data until then. If you keep using the service after that date, the changed terms apply. Changes that only benefit you, or that the law requires, apply without this notice and cannot be objected to. If you object to a change, we may end your account on the date it takes effect. If you have paid for a period that runs beyond that date, we refund the unused part.",
      },
      language: {
        title: "Language",
        body: (o) =>
          `These terms are written in ${o.bindingLanguage}. Translations into other languages are provided for convenience only; where a translation differs, the ${o.bindingLanguage} version prevails.`,
      },
      law: {
        title: "Governing law",
        body: (o) =>
          `These terms are governed by Swiss law, excluding its conflict-of-laws rules. As far as legally permissible, the place of jurisdiction is ${o.city} (${o.region}), ${o.country}.`,
      },
    },
  },
};
