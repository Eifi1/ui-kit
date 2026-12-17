import { useId, useState, useRef } from "react";
import type { ComponentType } from "react";
import {
  AmountInput,
  BesideField,
  Checkbox,
  cn,
  Combobox,
  CountrySelect,
  DatePicker,
  EntityCombobox,
  FieldChevron,
  FieldHint,
  FieldSuggestion,
  FieldLabel,
  FloatingField,
  HelpPopover,
  InlineEntityCombobox,
  Input,
  MonthPicker,
  MultiSelect,
  NumberInput,
  SearchField,
  Select,
  Textarea,
  usePhoneLayout,
  FIELD_BASE,
  FIELD_BOX,
  FIELD_DISPLAY,
  FIELD_FLOATING_PAD,
  FIELD_INVALID,
  FIELD_TRIGGER,
  FIELD_WRITABLE_LOOK,
  FLOATING_INPUT_CLASS,
  FLOATING_LABEL_CLASS,
  FLOATING_LABEL_STATIC,
  LABEL_ABOVE_BOX,
  ToggleGroup,
} from "@eifi1/ui-kit";
import { ConstList, Example, Note, Row, Stage, code } from "../lib/section";
import { TimeInput } from "../../../src/components/time-input";

/** The three the trigger specimen cycles through — a stand-in for a real menu, so
 *  the trigger is something you can actually operate rather than a still. */
const CURRENCIES = ["EUR", "GBP", "USD"] as const;

/** Not state: the field it sits in is `readOnly`, and a setter nothing can call
 *  would only suggest otherwise. */
const TWO_FACTOR_CODE = "8392 1174";

export function Fields() {
  // Every `invalid` below is DERIVED from the value rather than hardcoded, because
  // a permanently-rose field shows you the colour and nothing about the prop. Type
  // into these and the ring arrives and leaves.
  const [text, setText] = useState("");
  const [holder, setHolder] = useState("Amelia Fournier");
  const [email, setEmail] = useState("amelia.example.org");
  const [password, setPassword] = useState("correct horse");
  const [pin, setPin] = useState("");
  const [due, setDue] = useState("2026-10-01");
  const [amount, setAmount] = useState("1042.50");
  const [subject, setSubject] = useState("");
  const [kind, setKind] = useState("transfer");
  const [account, setAccount] = useState("");
  const [accountType, setAccountType] = useState("business");
  const [currency, setCurrency] = useState("EUR");
  const [notes, setNotes] = useState("");
  const [bio, setBio] = useState("Treasury, since 2019.");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [handRolled, setHandRolled] = useState("");
  const [handRolledPick, setHandRolledPick] = useState("EUR");
  const [triggerIdx, setTriggerIdx] = useState(0);
  const [query, setQuery] = useState("transfer");
  const [plainQuery, setPlainQuery] = useState("");
  const [inlineClassQuery, setInlineClassQuery] = useState("");
  const [multiPick, setMultiPick] = useState<string[]>(["de", "ch"]);
  const [rtlQuery, setRtlQuery] = useState("بحث");
  const [iban, setIban] = useState("DE89 3704 0044");
  const [statesAccount, setStatesAccount] = useState("");
  const [statesReason, setStatesReason] = useState("");
  const [staticRef, setStaticRef] = useState("INV-2026-0142");
  const [period, setPeriod] = useState("q3");
  const [listPick, setListPick] = useState("eur");
  const [status, setStatus] = useState("cleared");

  // Ids are ours to mint here because these specimens assemble FloatingField by
  // hand; the Input/Select/Textarea wrappers generate their own.
  const referenceId = useId();
  const displayId = useId();
  const handRolledId = useId();
  const handRolledPickId = useId();
  const staticId = useId();
  const ibanHintId = useId();

  // The display treatment is not a style you choose, it is a style the VIEWPORT
  // chooses — so the specimen says out loud whether it is switched on right now.
  const isPhone = usePhoneLayout();

  const emailInvalid = email.trim() !== "" && !email.includes("@");
  const reasonInvalid = reason.length > 80;
  const ibanDigits = iban.replace(/\s/g, "");
  const ibanError = ibanDigits.length === 22 ? undefined : `That IBAN has ${ibanDigits.length} characters, not 22.`;

  return (
    <>
      <Example
        label="Input — unlabelled and labelled"
        hint="the label is not a sibling <label> but a float inside the field's top strip"
      >
        {/* Bottoms aligned: a labelled Input is 42px and an unlabelled one 38px (the
            label strip), so centred side by side the pair sat 2px off at both edges. */}
        <Row className="items-end">
          <Input
            className="w-56 max-w-full"
            placeholder="Payee reference"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Input
            className="w-56 max-w-full"
            label="Account holder"
            value={holder}
            onChange={(e) => setHolder(e.target.value)}
          />
          {/* Both flags on purpose: `disabled` is the specimen, `readOnly` is what
              keeps React from warning about a value with no onChange. */}
          <Input className="w-56 max-w-full" label="Closed on" disabled readOnly value="12 March 2024" />
        </Row>
        <p className="mt-3 text-xs text-muted">
          Clear the second field and click away: the label drops back to the centre. The float is driven by{" "}
          <code className="font-mono">:placeholder-shown</code>, which is why a labelled Input forces its placeholder to
          a single space — pass your own and it is ignored.
        </p>
      </Example>

      <Example label="Input — invalid" hint="type something without an @ to raise the ring">
        {/* items-end: labelled (42px) and unlabelled (38px) fields share a baseline. */}
        <Stage className="items-end">
          <Input
            className="w-56 max-w-full"
            label="Email"
            type="email"
            invalid={emailInvalid}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            className="w-56 max-w-full"
            placeholder="Email (unlabelled)"
            type="email"
            invalid={emailInvalid}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Stage>
        <p className="mt-3 text-xs text-muted">
          The highlight is a border <em>plus</em> a 1px ring, not a thicker border. A ring is a box-shadow, so it adds
          no layout and nothing beside the field moves when the value arrives — and at 125% display scaling the two
          together guarantee one fully covered device pixel on the vertical edges, which a lone 1px border does not.
        </p>
      </Example>

      <Example
        label="Input — password reveal"
        hint="type=password gets an eye toggle — a real tab stop with aria-pressed, named by passwordLabels"
      >
        {/* items-end: labelled (42px) and unlabelled (38px) fields share a baseline. */}
        <Stage className="items-end">
          <Input
            className="w-56 max-w-full"
            label="Passphrase"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            className="w-56 max-w-full"
            type="password"
            placeholder="PIN (unlabelled)"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          {/* The toggle is the one string Input renders on its own behalf, so it is the
              one `passwordLabels` translates — it is the eye's accessible name. */}
          <Input
            className="w-56 max-w-full"
            label="Kennwort"
            type="password"
            passwordLabels={{ show: "Kennwort anzeigen", hide: "Kennwort verbergen" }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            className="w-56 max-w-full"
            label="Disabled — no reveal either"
            type="password"
            disabled
            readOnly
            value="hunter2"
          />
        </Stage>
        <p className="mt-3 text-xs text-muted">
          The third field passes{" "}
          <code className="font-mono">
            passwordLabels={"{{"} show, hide {"}}"}
          </code>{" "}
          — without it the names come from <code className="font-mono">&lt;UiKitProvider labels&gt;</code>, then
          English. A disabled field disables its toggle too: a value the user may not edit is not one the keyboard may
          reveal.
        </p>
      </Example>

      <Example
        label="Input, Select, Textarea — states"
        hint="default · disabled · readOnly · invalid · error — one row per control"
      >
        <Stage>
          <div data-stage="wide" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Input label="Default" defaultValue="Amelia" />
              <Input label="Disabled" disabled readOnly value="Amelia" />
              <Input label="Read-only" readOnly value="Amelia" />
              <Input label="Invalid" invalid defaultValue="Amelia" />
              <Input
                label="IBAN"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                error={ibanError}
                aria-describedby={ibanHintId}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Select label="Default" defaultValue="b">
                <option value="b">Business</option>
                <option value="p">Personal</option>
              </Select>
              <Select label="Disabled" disabled defaultValue="b">
                <option value="b">Business</option>
              </Select>
              {/* A caller's own aria-invalid — what a form library's control slot sets —
                  paints as well as announces, the same as `invalid`. */}
              <Select label="aria-invalid" aria-invalid defaultValue="">
                <option value="">Choose…</option>
                <option value="b">Business</option>
              </Select>
              <Select label="Invalid" invalid defaultValue="">
                <option value="">Choose…</option>
                <option value="b">Business</option>
              </Select>
              <Select
                label="Account"
                value={statesAccount}
                onChange={(e) => setStatesAccount(e.target.value)}
                error={statesAccount === "" ? "Choose the account to settle from." : undefined}
              >
                <option value="">Choose…</option>
                <option value="current">Current — 2051</option>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Textarea rows={2} label="Default" defaultValue="Treasury" />
              <Textarea rows={2} label="Disabled" disabled defaultValue="Treasury" />
              <Textarea rows={2} label="Read-only" readOnly defaultValue="Treasury" />
              <Textarea rows={2} label="Invalid" invalid defaultValue="Treasury" />
              <Textarea
                rows={2}
                label="Reason"
                value={statesReason}
                onChange={(e) => setStatesReason(e.target.value)}
                error={statesReason.trim() === "" ? "Say why the entry is returned." : undefined}
              />
            </div>
            <p id={ibanHintId} className="text-xs text-muted">
              IBAN hint: 22 characters for a German account — this line is the IBAN field&apos;s own{" "}
              <code className="font-mono">aria-describedby</code>.
            </p>
          </div>
        </Stage>
        <p className="text-xs text-muted">
          The last column passes <code className="font-mono">error</code>: the message renders under the field, implies{" "}
          <code className="font-mono">invalid</code>, and is attached through{" "}
          <code className="font-mono">aria-describedby</code> — MERGED with one the caller passed (the IBAN field keeps
          pointing at its hint line and adds the error after it). Type a valid IBAN, pick an account or give a reason
          and the message goes; a falsy <code className="font-mono">error</code> (
          <code className="font-mono">undefined</code>, <code className="font-mono">&quot;&quot;</code>,{" "}
          <code className="font-mono">false</code>) renders nothing and leaves the DOM exactly as without the prop.
        </p>
      </Example>

      <Example
        label='Input — variant="display"'
        hint={`applies only in the phone layout; usePhoneLayout() says ${String(isPhone)} right now`}
      >
        <Stage>
          <div className="space-y-4">
            <Input label="Subject" variant="display" value={subject} onChange={(e) => setSubject(e.target.value)} />
            {/* The same treatment assembled by hand, so it is visible on a desktop
                too: FIELD_DISPLAY plus the size/weight the control adds on top, with
                the label kept in the accessibility tree by `srOnlyLabel`. This is
                character-for-character what the Input above becomes under 768px. */}
            <FloatingField htmlFor={displayId} label="Subject" srOnlyLabel>
              <input
                id={displayId}
                className={cn(FIELD_DISPLAY, "text-xl font-semibold leading-snug")}
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </FloatingField>
          </div>
        </Stage>
        <p className="mt-3 text-xs text-muted">
          Narrow the window past 768px and the first field becomes the second. The chrome goes so the one field a form
          is about reads as the thing itself; a hairline baseline stays, and the label goes{" "}
          <code className="font-mono">sr-only</code> rather than away — display type is legible to the eye, not to a
          screen reader.
        </p>
      </Example>

      <Example
        label="Input — read-only, and the opt-out"
        hint="FIELD_WRITABLE_LOOK cancels the grey for a field that is readOnly for some other reason"
      >
        <Stage>
          <Input className="w-56 max-w-full" label="IBAN" readOnly value="DE02 1203 0000 0000 2020 51" />
          <Input
            className="w-56 max-w-full"
            label="Two-factor code"
            readOnly
            inputClassName={FIELD_WRITABLE_LOOK}
            value={TWO_FACTOR_CODE}
          />
        </Stage>
        <p className="mt-3 text-xs text-muted">
          The grey is matched on the <code className="font-mono">[readonly]</code> ATTRIBUTE, never the{" "}
          <code className="font-mono">:read-only</code> pseudo-class — per Selectors 4 that pseudo-class matches
          everything that is not <code className="font-mono">:read-write</code>, so it also caught every{" "}
          <code className="font-mono">&lt;select&gt;</code> and every field-styled button and painted three
          different-looking families out of one field style.
        </p>
      </Example>

      <Example
        label="Input — native picker types and inputClassName"
        hint="date/time/month/week open their picker on a click anywhere in the field, not just the trailing glyph"
      >
        <Stage>
          <Input
            className="w-56 max-w-full"
            label="Value date"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <Input
            className="w-56 max-w-full"
            label="Amount"
            inputMode="decimal"
            inputClassName="tabular-nums text-right"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Stage>
        <p className="mt-3 text-xs text-muted">
          <code className="font-mono">className</code> and <code className="font-mono">inputClassName</code> are not
          interchangeable: once a <code className="font-mono">label</code> turns an Input into a FloatingField,{" "}
          <code className="font-mono">className</code> styles the WRAPPER, and{" "}
          <code className="font-mono">inputClassName</code> is the only way to reach the{" "}
          <code className="font-mono">&lt;input&gt;</code> itself.
        </p>
      </Example>

      <Example
        label="Select — unlabelled, labelled, invalid, disabled"
        hint="labelled selects always wear the static (already-floated) label, because a select always has a value"
      >
        <Stage>
          <Select
            className="w-56 max-w-full"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            aria-label="Entry kind"
          >
            <option value="transfer">Transfer</option>
            <option value="direct-debit">Direct debit</option>
            <option value="standing-order">Standing order</option>
          </Select>
          <Select
            className="w-56 max-w-full"
            label="Settlement account"
            invalid={account === ""}
            value={account}
            onChange={(e) => setAccount(e.target.value)}
          >
            <option value="">Choose…</option>
            <option value="current">Current — 2051</option>
            <option value="savings">Savings — 9930</option>
          </Select>
          {/* `disabled` alone is enough to keep React quiet about a value with no
              onChange — but it is still wired, because the specimen is about what
              the control DROPS when disabled, not about being a still. */}
          <Select
            className="w-56 max-w-full"
            label="Account type"
            disabled
            value={accountType}
            onChange={(e) => setAccountType(e.target.value)}
          >
            <option value="business">Business</option>
            <option value="personal">Personal</option>
          </Select>
        </Stage>
        <p className="mt-3 text-xs text-muted">
          Pick an account and the rose ring goes. The third select is disabled and has <em>dropped its chevron</em> on
          purpose: the arrow is the one thing on the control that promises a choice, and a read-only account type that
          still looked like a picker is what produced the rule.
        </p>
      </Example>

      <Example
        label="Select — size, and selectClassName"
        hint='size="sm" is the 28px toolbar select; a NUMBER is still the native list-box rows'
      >
        <Stage>
          <div className="flex items-center gap-2">
            <Select size="sm" aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="q3">Q3 2026</option>
              <option value="q2">Q2 2026</option>
            </Select>
            <span className="text-xs text-muted">size=&quot;sm&quot; · {period}</span>
          </div>
          {/* `selectClassName` reaches the <select>; `className` (the width here) stays
              on the wrapper the chevron is positioned against. */}
          <Select
            label="Fee currency (monospace)"
            selectClassName="font-mono tabular-nums"
            value={handRolledPick}
            onChange={(e) => setHandRolledPick(e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            size={4}
            aria-label="Currency list box"
            value={listPick}
            onChange={(e) => setListPick(e.target.value)}
          >
            <option value="eur">EUR — Euro</option>
            <option value="gbp">GBP — Pound sterling</option>
            <option value="usd">USD — US dollar</option>
            <option value="chf">CHF — Swiss franc</option>
            <option value="jpy">JPY — Yen</option>
          </Select>
          {/* `multiple`: a list box too, and labelled — the floated label takes the top
              strip, so the first row starts under it. */}
          <Select
            label="Markets (multiple)"
            multiple
            size={4}
            value={multiPick}
            onChange={(e) => setMultiPick(Array.from(e.target.selectedOptions, (o) => o.value))}
          >
            <option value="de">Germany</option>
            <option value="at">Austria</option>
            <option value="ch">Switzerland</option>
            <option value="fr">France</option>
            <option value="it">Italy</option>
          </Select>
        </Stage>
        <p className="text-xs text-muted">
          <code className="font-mono">size=&quot;sm&quot;</code> is honoured by unlabelled selects only — a floating
          label needs the tall box to float in, so a labelled Select ignores it.{" "}
          <code className="font-mono">size={"{4}"}</code> passes straight through as the HTML attribute (the rows of a
          list box; picked: <code className="font-mono">{listPick}</code>). Above 1, or with{" "}
          <code className="font-mono">multiple</code>, the browser draws a list box and the Select drops its chevron and
          the end padding reserved for it, so no row is clipped and nothing sits on the text. Ctrl/⌘-click picks several
          in the last one: <code className="font-mono">{JSON.stringify(multiPick)}</code>.
        </p>
      </Example>

      <SelectGroupInValue />

      <Example
        label="FieldHint — the “?” on the label line"
        hint="a button, not a bare glyph: hover alone puts the explanation out of reach of a keyboard and of every touch device"
      >
        <Stage>
          <div className="space-y-4">
            <Select
              className="w-64 max-w-full"
              label="Settlement currency"
              hint={<FieldHint label="The currency the counterparty is paid in." side="right" />}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            {/* An ANIMATED label places the hint differently: it follows the label
                rather than sitting at the far end of the strip, because the controls
                that carry an animated label are the ones with something at the right
                edge of the field (a calculator, a stepper) for it to collide with. */}
            <FloatingField
              className="w-64 max-w-full"
              htmlFor={referenceId}
              label="Payment reference"
              hint={<FieldHint label="Shown on the counterparty's statement." side="right" />}
            >
              <input
                id={referenceId}
                className={FLOATING_INPUT_CLASS}
                placeholder=" "
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </FloatingField>
            {/* `aria-label` shortens what a screen reader hears without shortening
                what the bubble shows — by default the bubble text IS the name. */}
            <Select
              className="w-64 max-w-full"
              label="Booking date basis"
              hint={
                <FieldHint
                  label="Value date is when the money moves; booking date is when the bank records it. Statements sort by booking date."
                  aria-label="About the date basis"
                />
              }
              defaultValue="value"
            >
              <option value="value">Value date</option>
              <option value="booking">Booking date</option>
            </Select>
            <div>
              <p className="mb-2 text-xs text-muted">
                Every side — hover or tab to each. <code>start</code> (the default) and <code>end</code> follow the
                reading direction; <code>left</code>/<code>right</code> are the screen&apos;s. The bubble is portalled,
                so it measures itself and turns round when the chosen side would not fit.
              </p>
              <Row>
                {(["start", "end", "left", "right", "top", "bottom"] as const).map((side) => (
                  <span key={side} className="inline-flex items-center gap-1.5">
                    <FieldHint label={`side="${side}"`} side={side} />
                    <code className="font-mono text-xs text-secondary">{side}</code>
                  </span>
                ))}
              </Row>
            </div>
          </div>
        </Stage>
      </Example>

      <Example
        label="HelpPopover — paragraph-long help behind “?”"
        hint="tap, click or Enter opens it; Escape, a second press or a press outside closes it — at every text size and on a phone"
      >
        <Stage>
          <div className="space-y-4">
            {/* The status explanation, ~500 characters, is no
                FieldHint: a FieldHint prints its words under the field on a touch screen and
                at Large — the longest thing in the form. Help the field
                is usable without goes behind this "?" instead; a fact stays a FieldHint. */}
            <Select
              className="w-64 max-w-full"
              label="Status"
              hint={
                <HelpPopover label="What do the statuses mean?">
                  <p>
                    <strong>Pending</strong> — entered here, not yet seen by the bank.
                  </p>
                  <p>
                    <strong>Accepted</strong> — the bank has it, but it has not been booked.
                  </p>
                  <p>
                    <strong>Cleared</strong> — booked: it is on the statement.
                  </p>
                  <p>
                    <strong>Reconciled</strong> — checked against the statement and locked.
                  </p>
                </HelpPopover>
              }
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="cleared">Cleared</option>
              <option value="reconciled">Reconciled</option>
            </Select>
            {/* The pair side by side: the FACT stays a FieldHint (a caption at Large and
                on touch), the HELP is a HelpPopover (a "?" at every size). */}
            <Input
              className="w-64 max-w-full"
              label="Settlement date"
              hint={<FieldHint label="Two working days after the trade." />}
            />
            <Input
              className="w-64 max-w-full"
              label="Reference"
              hint={
                <HelpPopover label="About the reference">
                  The bank prints it on the counterparty&apos;s statement, so they can match the payment to an invoice.
                  Leave it empty for a transfer between your own accounts.
                </HelpPopover>
              }
            />
          </div>
        </Stage>
        <Note>
          <strong>Help, not a fact</strong> (text size §10.23): a FieldHint holds a fact — a format, a limit, a
          consequence — and turns into the field&apos;s caption at Large and on a touch screen, because a fact a finger
          cannot hover open is a fact the reader does not have. Help the field is usable without — why, how, what the
          options mean — may sit behind this &ldquo;?&rdquo;, which stays a &ldquo;?&rdquo; at every size and opens the
          kit Popover: a dialog named by <code className="font-mono">label</code> (a short question, or &ldquo;About
          …&rdquo;) and described by the help, with the focus inside it. Any field that takes a{" "}
          <code className="font-mono">hint</code> puts it on its label line.
        </Note>
      </Example>

      <Example
        label="help beside hint — the fact as the caption, the help behind the one “?”"
        hint="every field that takes hint takes help; the fact is printed at every text size, the help opens on a tap"
      >
        <Stage>
          <div className="space-y-4">
            {/* Round 0.36 (a "How it was measured" field): a field with a fact AND
                help had one slot for both. Now the fact is `hint` and the help is `help`;
                the help's "?" is the field's only one, so the FieldHint beside it is
                printed as the caption at every size instead of drawing a second "?". */}
            <Select
              className="w-72 max-w-full"
              label="How it was measured"
              defaultValue="out_return"
              hint={<FieldHint label="A loop fills two load columns: out and return." />}
              help={
                <>
                  <p>
                    <strong>Steer through</strong> — one stroke through the whole travel, logged on one rod; it
                    describes both.
                  </p>
                  <p>
                    <strong>Out and return</strong> — the wheel turned out and back, so the sheet holds the loop the rod
                    draws, friction included.
                  </p>
                </>
              }
            >
              <option value="steer_through">Steer through</option>
              <option value="out_return">Out and return</option>
            </Select>
            <Input
              className="w-72 max-w-full"
              label="Reference"
              hint="At most 35 characters."
              help="The bank prints it on the other side's statement, so they can match the payment to an invoice. Leave it empty for a transfer between your own accounts."
            />
            <Input className="w-72 max-w-full" label="Payee" help="The name the bank shows on your statement." />
          </div>
        </Stage>
        <Note>
          <strong>One &ldquo;?&rdquo; per field</strong> (text size §4): <code className="font-mono">hint</code> is the
          fact, a caption under the field that its <code className="font-mono">aria-describedby</code> names;{" "}
          <code className="font-mono">help</code> is the help, a HelpPopover on the label line named &ldquo;About{" "}
          <em>label</em>&rdquo; in the reader&apos;s language (pass a HelpPopover to name it yourself). While{" "}
          <code className="font-mono">help</code> is set, a FieldHint hint draws no &ldquo;?&rdquo; of its own: two
          marks that look the same would open different things.
        </Note>
      </Example>

      <Example label="Textarea" hint="type past 80 characters in the third to raise the ring">
        <Stage>
          <div data-stage="wide" className="grid gap-4 sm:grid-cols-2">
            <Textarea
              rows={3}
              placeholder="Internal note (unlabelled)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Textarea rows={3} label="About" value={bio} onChange={(e) => setBio(e.target.value)} />
            <div>
              <Textarea
                rows={3}
                label="Reason for return"
                invalid={reasonInvalid}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted">{reason.length} / 80</p>
            </div>
          </div>
        </Stage>
        <p className="mt-3 text-xs text-muted">
          Textarea has no <code className="font-mono">inputClassName</code> escape hatch and no{" "}
          <code className="font-mono">hint</code> slot — on a labelled one, <code className="font-mono">className</code>{" "}
          reaches the wrapper only. Compose with <code className="font-mono">FloatingField</code> directly if you need
          either.
        </p>
      </Example>

      <Example
        label="FloatingField, FieldLabel, FieldChevron — composing your own"
        hint="everything above is these three plus the class constants; this is what a control the kit does not ship looks like"
      >
        <Stage>
          <Row className="items-start">
            {/* The animated half, assembled from the raw constants. Note the ORDER:
                FLOATING_LABEL_CLASS compiles to `peer-*`, a sibling selector, so the
                label has to come AFTER the input it follows — a label nested in a
                wrapper, or placed before, simply never floats. */}
            <div className="relative w-56 max-w-full">
              <input
                id={handRolledId}
                className={FLOATING_INPUT_CLASS}
                placeholder=" "
                value={handRolled}
                onChange={(e) => setHandRolled(e.target.value)}
              />
              <label htmlFor={handRolledId} className={FLOATING_LABEL_CLASS}>
                Counterparty
              </label>
            </div>

            {/* The static half. FLOATING_LABEL_STATIC on a real <label> because a
                <select> is labelable; FieldLabel next door is the same placement as
                a <span>, for a trigger that is a <button> and therefore is not. */}
            {/* FIELD_BOX rather than a bare `relative`: the chevron centres on this box,
                so it keeps its own height in a row that stretches its items (0.69). And
                LABEL_ABOVE_BOX: at Large the label stands above the field, and the box's
                grid keeps the chevron in the field's row, not on label and field together. */}
            <div className={cn(FIELD_BOX, LABEL_ABOVE_BOX, "w-56 max-w-full")}>
              <select
                id={handRolledPickId}
                className={cn(FIELD_BASE, FIELD_FLOATING_PAD, "appearance-none pe-9")}
                value={handRolledPick}
                onChange={(e) => setHandRolledPick(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <label htmlFor={handRolledPickId} className={FLOATING_LABEL_STATIC}>
                Fee currency
              </label>
              <FieldChevron />
            </div>

            {/* FloatingField with `staticLabel`: the label is always floated, for a
                control that always has a value. `srOnlyLabel` is shown in the display
                specimen above, `hint` in the FieldHint one. */}
            <FloatingField className="w-56 max-w-full" htmlFor={staticId} label="Invoice number" staticLabel>
              <input
                id={staticId}
                className={cn(FIELD_BASE, FIELD_FLOATING_PAD)}
                value={staticRef}
                onChange={(e) => setStaticRef(e.target.value)}
              />
            </FloatingField>

            {/* A dropdown trigger: FIELD_TRIGGER is FIELD_BASE as a flex row, and it
                carries `relative` precisely so FieldChevron can centre on the FIELD
                box. As an ordinary flex child the chevron centres on the CONTENT box
                instead, which FIELD_FLOATING_PAD has already pushed down — that is
                how a labelled picker's chevron ended up sitting lower than the native
                select's beside it. */}
            <div className="relative w-56 max-w-full">
              <FieldLabel>Settlement currency</FieldLabel>
              <button
                type="button"
                onClick={() => setTriggerIdx((i) => (i + 1) % CURRENCIES.length)}
                className={cn(FIELD_TRIGGER, FIELD_FLOATING_PAD, "pe-9")}
              >
                <span className="truncate">{CURRENCIES[triggerIdx]}</span>
                <FieldChevron />
              </button>
            </div>
          </Row>
        </Stage>
      </Example>

      <Example label="SearchField" hint="controlled, and emits a plain string rather than an event">
        <Stage>
          <div className="space-y-4">
            <SearchField value={query} onChange={setQuery} aria-label="Filter entries" clearLabel="Clear filter" />
            <SearchField
              value={plainQuery}
              onChange={setPlainQuery}
              aria-label="Filter entries (no clear)"
              placeholder="No clearLabel, no ×"
            />
            {/* `inputClassName` reaches the <input>; `className` only the wrapper the
                icon and the × are positioned against. */}
            <SearchField
              value={inlineClassQuery}
              onChange={setInlineClassQuery}
              aria-label="Filter by reference"
              placeholder="Reference (monospace)"
              clearLabel="Clear reference"
              inputClassName="font-mono"
            />
            <SearchField
              value=""
              onChange={() => {}}
              aria-label="Filter (disabled)"
              clearLabel="Clear filter"
              disabled
            />
            <div dir="rtl">
              <SearchField value={rtlQuery} onChange={setRtlQuery} aria-label="تصفية القيود" clearLabel="مسح" />
            </div>
            <p className="text-xs text-muted">
              Current value: <code className="font-mono">{JSON.stringify(query)}</code>
            </p>
          </div>
        </Stage>
        <p className="mt-3 text-xs text-muted">
          A name is required — <code className="font-mono">aria-label</code> — and the placeholder falls back to it,
          never the other way round — a placeholder vanishes the moment someone types, so a field named only by one is
          unnamed exactly when a screen-reader user is working in it. Omitting{" "}
          <code className="font-mono">clearLabel</code> removes the clear button entirely, and the end padding with it;
          that is a decision, not a default. Chrome paints its own native cross on{" "}
          <code className="font-mono">type=&quot;search&quot;</code>, so the kit suppresses it and keeps the named one
          that also returns focus to the input. The last field sits in{" "}
          <code className="font-mono">dir=&quot;rtl&quot;</code>: the icon and the clear button are placed with logical
          sides, so they swap ends with the writing direction.
        </p>
      </Example>

      <Note>
        <strong>`invalid` paints and announces; `error` also explains.</strong>{" "}
        <code className="font-mono">invalid</code> sets <code className="font-mono">aria-invalid</code> on the control
        and applies <code className="font-mono">FIELD_INVALID</code> — the two were fused into one prop because writing
        the attribute by hand announced the problem and painted nothing. A caller&apos;s own{" "}
        <code className="font-mono">aria-invalid</code> (what a form library sets) now paints too, on all three.{" "}
        <code className="font-mono">error</code> is the message: rendered under the field and wired through{" "}
        <code className="font-mono">aria-describedby</code>, merged with any id you pass. Use{" "}
        <code className="font-mono">invalid</code> alone when the message lives elsewhere — a summary at the top of a
        dialog.
      </Note>

      <Note>
        <strong>Fields follow the palette like everything else.</strong> The surface, the text, the border, the floating
        label, the focus ring and the invalid highlight are all tokens (<code className="font-mono">--bg-surface</code>,{" "}
        <code className="font-mono">--text-primary</code>, <code className="font-mono">--brand</code>,{" "}
        <code className="font-mono">--danger-border</code>), so switching the palette in the top bar re-skins the field
        interiors with the cards around them. The class constants a custom field is composed from are on the Helpers
        page.
      </Note>
    </>
  );
}

/**
 * The class constants a consumer composes its own field from. Public API with no
 * rendering of its own, so it lives with the other helpers, not among the fields.
 */
/** `groupInValue` (0.73.1): the closed field names the option's group as well. */
function SelectGroupInValue() {
  const [quantity, setQuantity] = useState("speed-mean");
  const options = (
    <>
      <optgroup label="Speed">
        <option value="speed-mean">Mean in mm/s</option>
        <option value="speed-max">Maximum in mm/s</option>
      </optgroup>
      <optgroup label="Force">
        <option value="force-mean">Mean in N</option>
        <option value="force-max">Maximum in N</option>
      </optgroup>
      <option value="none">No quantity</option>
    </>
  );
  return (
    <Example
      label="Select — groupInValue"
      hint="the closed field names the chosen option's group; the open list is the browser's, a heading per group"
    >
      <Stage>
        <Select
          className="w-72 max-w-full"
          label="Quantity"
          groupInValue
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        >
          {options}
        </Select>
        <Select
          className="w-56 max-w-full"
          aria-label="Quantity (unlabelled)"
          groupInValue
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        >
          {options}
        </Select>
        <Select
          size="sm"
          aria-label="Quantity (small)"
          groupInValue
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        >
          {options}
        </Select>
        <Select className="w-72 max-w-full" label="Quantity (disabled)" groupInValue disabled value={quantity}>
          {options}
        </Select>
      </Stage>
      <Note>
        &ldquo;Mean in mm/s&rdquo; and &ldquo;Mean in N&rdquo; alone do not say which quantity is chosen; with{" "}
        <code className="font-mono">groupInValue</code> the closed field reads &ldquo;Speed · Mean in mm/s&rdquo;. The
        words are the <code className="font-mono">optgroup</code>&apos;s and the option&apos;s, joined by the kit&apos;s
        &ldquo; · &rdquo;, so they read the same in any language. Assistive tech still reads the select&apos;s own
        value; the joined text is drawn over it and ends in an ellipsis where the field is narrow.
      </Note>
    </Example>
  );
}

export function FieldClassConstants() {
  return (
    <>
      <Example
        label="Exported class constants"
        hint="public API: a consumer composes its own controls from these, so they are shown as their literal values"
      >
        <ConstList
          items={[
            ["FIELD_BASE", FIELD_BASE],
            ["FIELD_WRITABLE_LOOK", FIELD_WRITABLE_LOOK],
            ["FIELD_FLOATING_PAD", FIELD_FLOATING_PAD],
            ["FIELD_INVALID", FIELD_INVALID],
            ["FIELD_DISPLAY", FIELD_DISPLAY],
            ["FIELD_TRIGGER", FIELD_TRIGGER],
            ["FLOATING_INPUT_CLASS", FLOATING_INPUT_CLASS],
            ["FLOATING_LABEL_CLASS", FLOATING_LABEL_CLASS],
            ["FLOATING_LABEL_STATIC", FLOATING_LABEL_STATIC],
          ]}
        />
      </Example>
    </>
  );
}

/* ── since 0.25 ─────────────────────────────────────────────────────────── */

// A recorder export with decimal commas — every row has the commas whose tails the
// report was about.
const TABLE = [
  "zeit;soll;ist",
  ...Array.from({ length: 40 }, (_, i) => {
    const t = (i * 0.5).toFixed(1).replace(".", ",");
    const set = (i < 8 ? 20 : 22).toFixed(1).replace(".", ",");
    const act = (i < 8 ? 19.8 : 22 - 2.2 * Math.exp(-(i - 8) / 5)).toFixed(2).replace(".", ",");
    return `${t};${set};${act}`;
  }),
].join("\n");

const NOTES = Array.from(
  { length: 12 },
  (_, i) => `Run ${i + 1}: gently quiet, typography by jumping glyphs; quality kept, yields okay.`,
).join("\n");

/** Where to put the fields: so many pixels of the line on its way out left below the
 *  strip. The field's lines are 20px (text-sm), and three lines are scrolled past. */
const POSITIONS = {
  tails: 4,
  half: 10,
  more: 13,
  boundary: 0,
  top: -1,
} as const;

type Position = keyof typeof POSITIONS;

const scrollFor = (position: Position) => {
  const left = POSITIONS[position];
  if (left < 0) return 0;
  return left === 0 ? 60 : 60 + (20 - left);
};

/** Open in the state the report was about — a line scrolled all but its tails away.
 *  Module-level, so it is one stable ref and runs on mount only, never under typing. */
const opened = (el: HTMLTextAreaElement | null) => {
  if (el) el.scrollTop = scrollFor("tails");
};

export function TextareaEdge025Demo() {
  const [table, setTable] = useState(TABLE);
  const [notes, setNotes] = useState(NOTES);
  const [position, setPosition] = useState<Position>("tails");
  const box = useRef<HTMLDivElement>(null);
  const place = (next: Position) => {
    setPosition(next);
    for (const field of box.current?.querySelectorAll("textarea") ?? []) field.scrollTop = scrollFor(next);
  };
  return (
    <Example
      label="Textarea — the label strip's lower edge"
      hint="both fields open with a line scrolled all but its tails under the label; pick another position"
    >
      <div className="flex flex-col gap-4">
        <ToggleGroup
          aria-label="Scroll position"
          size="sm"
          value={position}
          onChange={(v) => place(v as Position)}
          options={[
            { value: "tails", label: "4px left" },
            { value: "half", label: "Half a line" },
            { value: "more", label: "13px left" },
            { value: "boundary", label: "On a line" },
            { value: "top", label: "At rest" },
          ]}
        />
        <div ref={box} className="grid gap-4 md:grid-cols-2">
          <Textarea
            ref={opened}
            label="Paste a table"
            rows={5}
            wrap="off"
            spellCheck={false}
            className="font-mono"
            value={table}
            onChange={(e) => setTable(e.target.value)}
          />
          <Textarea
            ref={opened}
            label="Notes on the runs"
            rows={5}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Note>
          Under the label strip, a line scrolled most of the way out left a row of comma tails above the first whole
          line. The strip&apos;s edge now follows the scroll. Half a line or less left: covered, solid, to exactly where
          that line ends — the strip snaps to the line box, and the next line is untouched. More than half: a 3px soft
          edge instead of a cut. On a line boundary, and at rest, nothing at all — an unscrolled first line is never
          covered. It is a pseudo-element of the strip, so it inherits the strip&apos;s surface ({code("--bg-surface")},{" "}
          {code("--bg-surface-2")} when disabled or read-only, both themes), its scrollbar inset and its RTL side.
        </Note>
      </div>
    </Example>
  );
}

/* ── since 0.22 ─────────────────────────────────────────────────────────── */

export function Fields022Demo() {
  const [note, setNote] = useState("");
  const [subject, setSubject] = useState("Maintenance on Saturday");
  const [start, setStart] = useState("08:30");
  return (
    <Example label="Placeholder, hint and counter on a labelled field" hint="the field anatomy, one slot each">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Access note" placeholder="e.g. the key is with the caretaker" />
        <Input label="IBAN" hint="22 characters, spaces allowed" />
        <Input label="Interest rate" hint={<FieldHint label="Per year, before tax" />} />
        <TimeInput label="Start" value={start} onValueChange={setStart} hint="Local time at the site" />
        <Input label="Subject" maxLength={60} showCount value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Input aria-label="Reference" placeholder="Reference" hint={<FieldHint label="From the letter, top right" />} />
        <div className="sm:col-span-2">
          <Textarea
            label="Note for the tenant"
            placeholder="Anything they should know before the visit"
            hint="Shown in the tenant's inbox"
            maxLength={120}
            showCount
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>
      <Note>
        A labelled field keeps a caller&apos;s {code("placeholder")} and shows it once the label has floated up (focus
        the first field). {code("hint")} follows Select&apos;s rule: text is a caption under the field, on its{" "}
        {code("aria-describedby")} before any error; a {code("FieldHint")} rides the label line, or the end edge when
        there is no label. {code("showCount")} with {code("maxLength")} reads as &quot;12 of 60 characters&quot; with
        the field and is announced only on entering the last tenth and at the limit — type into Subject to see the
        colours turn.
      </Note>
    </Example>
  );
}

/* ── FieldSuggestion ─────────────────────────────────────────────────────── */

/**
 * FieldSuggestion (App A dev #638): the caption under a field the app filled in, saying
 * where the value came from, with a button that takes it back out. Passed as the field's
 * `hint`, so the caption, its id and the control's `aria-describedby` are the field's own.
 */

const CATEGORIES = ["Groceries", "Gifts", "Postage & Shipping"];

/** App A's memo rule, in miniature: a memo that names postage fills an EMPTY category. */
function categoryFor(memo: string): string | null {
  return /\b(post|parcel|stamps?)\b/i.test(memo) ? "Postage & Shipping" : null;
}

export function FieldSuggestionDemo() {
  const [memo, setMemo] = useState("");
  const [category, setCategory] = useState("");
  const [fromMemo, setFromMemo] = useState(false);
  const [account, setAccount] = useState("Giro");
  const [lastUsed, setLastUsed] = useState(true);

  const onMemo = (next: string) => {
    setMemo(next);
    const suggested = categoryFor(next);
    // Never over a category somebody chose.
    if (suggested && (category === "" || fromMemo)) {
      setCategory(suggested);
      setFromMemo(true);
    }
  };

  return (
    <Example
      label="FieldSuggestion — where a prefilled value came from"
      hint="the field's hint while the value is the suggestion: a caption under it, and Clear to take it back"
    >
      <Stage>
        <Input label="Memo" value={memo} onChange={(e) => onMemo(e.target.value)} placeholder="Stamps for the post" />
        <Combobox
          label="Category"
          value={category}
          onChange={(next) => {
            setCategory(next);
            setFromMemo(false);
          }}
          options={CATEGORIES}
          hint={
            fromMemo ? (
              <FieldSuggestion
                from="From the memo"
                onClear={() => {
                  setCategory("");
                  setFromMemo(false);
                }}
              />
            ) : undefined
          }
        />
        <Input
          label="Account"
          value={account}
          onChange={(e) => {
            setAccount(e.target.value);
            setLastUsed(false);
          }}
          hint={
            lastUsed ? (
              <FieldSuggestion
                from="Last used"
                onClear={() => {
                  setAccount("");
                  setLastUsed(false);
                }}
              />
            ) : (
              "The account the row is booked to."
            )
          }
        />
      </Stage>
      <Note>
        The caption is a caption at every size and in every field that takes a {code("hint")}, the label-above{" "}
        {code("Field")} and the bound {code("Rhf*")} fields included. The button is named after the field (“Clear the
        suggestion for “Category””); without {code("onClear")} the caption is the words alone, and without{" "}
        {code("from")} it says “Suggested”. Once the user chooses, the app passes its own hint back.
      </Note>
    </Example>
  );
}

/**
 * Fields in a row a neighbour makes taller: a field without a hint keeps its own height
 * (FIELD_BOX), so its chevron stays on its middle; and BesideField sets a checkbox level
 * with the labelled fields beside it.
 */
export function FieldsTallerRowDemo() {
  const [level, setLevel] = useState("kind");
  const [quality, setQuality] = useState("all");
  const [from, setFrom] = useState("2026-12-01");
  const [back, setBack] = useState(true);
  return (
    <Example
      label="Fields in a row a neighbour makes taller"
      hint="the chevron of a field without a hint stays on its middle; BesideField sets a checkbox level with the fields"
    >
      <div className="space-y-6">
        {/* A grid row stretches its items: "Quality" is taller by its hint line. */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="kind">Kind</option>
            <option value="group">Group</option>
          </Select>
          <Select
            label="Quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            hint="Demeter counts as organic."
          >
            <option value="all">All</option>
            <option value="organic">Organic</option>
          </Select>
          <DatePicker label="From" value={from} onChange={setFrom} locale="en-GB" />
        </div>
        {/* `items-end`: the frames and the checkbox's box share a bottom edge. */}
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <Input label="Ramp list above (%)" defaultValue="80" inputMode="decimal" />
          <Input label="Repeats" defaultValue="3" inputMode="numeric" />
          <BesideField>
            <Checkbox label="Back to the start at the end" checked={back} onChange={(e) => setBack(e.target.checked)} />
          </BesideField>
        </div>
      </div>
      <div className="mt-3">
        <Note>
          A field with no hint, error or counter is not wrapped, so its own box is what the row lays out, and a grid or
          flex row stretches it to the tallest neighbour. Its chevron, clear × or calculator centre on that box, so
          every field&apos;s box has a height of its own (<code className="font-mono">FIELD_BOX</code>, for a control of
          your own): it stands at the top of the row, as a wrapped field does, and the chevron of “Level” stays on its
          select&apos;s middle. <code className="font-mono">BesideField</code> is a field&apos;s frame tall at every
          text size with its content centred: in a row with <code className="font-mono">items-end</code> the checkbox
          stays on the frames&apos; middle whether the labels stand in the frames or above them. A field with a hint or
          message under it does not belong in such a row; the bottom edge would be its text.
        </Note>
      </div>
    </Example>
  );
}

/** One specimen of {@link FieldPartsCentredDemo}: named by a label above or in the field,
 *  or by `aria-label` alone; with `commit` or without; its `className` is the row's. */
interface PartSpecimen {
  label?: string;
  name: string;
  commit?: true;
  className?: string;
}

const PART_OPTIONS = [
  { value: "food", label: "Food" },
  { value: "rent", label: "Rent" },
];

/** Each field family with an absolute part (`data-field-part`) — a chevron, a clear ×, a
 *  reveal toggle, a calendar glyph, a number field's end track — with a value, so the ×
 *  shows where a field has one. */
const PART_FAMILIES: [string, ComponentType<PartSpecimen>][] = [
  [
    "Select",
    function SelectPart({ label, name, commit, className }) {
      const [value, setValue] = useState("food");
      return (
        <Select
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={className}
        >
          <option value="food">Food</option>
          <option value="rent">Rent</option>
        </Select>
      );
    },
  ],
  [
    "Input (password)",
    function PasswordPart({ label, name, commit, className }) {
      return (
        <Input
          type="password"
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          defaultValue="hunter2"
          className={className}
        />
      );
    },
  ],
  [
    "NumberInput",
    function NumberPart({ label, name, commit, className }) {
      const [value, setValue] = useState("12");
      return (
        <NumberInput
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          suffix="km/h"
          className={className}
        />
      );
    },
  ],
  [
    "AmountInput",
    function AmountPart({ label, name, commit, className }) {
      const [value, setValue] = useState("12.50");
      return (
        <AmountInput
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          currency="CHF"
          className={className}
        />
      );
    },
  ],
  [
    "DatePicker",
    function DatePart({ label, name, commit, className }) {
      const [value, setValue] = useState("2026-12-01");
      return (
        <DatePicker
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          clearable
          locale="en-GB"
          className={className}
        />
      );
    },
  ],
  [
    "MonthPicker",
    function MonthPart({ label, name, commit, className }) {
      const [value, setValue] = useState("2026-12");
      return (
        <MonthPicker
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          locale="en-GB"
          className={className}
        />
      );
    },
  ],
  [
    "Combobox",
    function ComboboxPart({ label, name, commit, className }) {
      const [value, setValue] = useState("Food");
      return (
        <Combobox
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          options={["Food", "Rent"]}
          className={className}
        />
      );
    },
  ],
  [
    "InlineEntityCombobox",
    function InlinePart({ label, name, commit, className }) {
      const [value, setValue] = useState<string | null>("food");
      return (
        <InlineEntityCombobox<string>
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={(next) => setValue(next as string | null)}
          options={PART_OPTIONS}
          clearable
          className={className}
        />
      );
    },
  ],
  [
    "EntityCombobox",
    function EntityPart({ label, name, commit, className }) {
      const [value, setValue] = useState<string | null>("food");
      return (
        <EntityCombobox<string>
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={(next) => setValue(next as string | null)}
          options={PART_OPTIONS}
          clearable
          className={className}
        />
      );
    },
  ],
  [
    "CountrySelect",
    function CountryPart({ label, name, commit, className }) {
      const [value, setValue] = useState<string | null>("CH");
      return (
        <CountrySelect
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          clearable
          className={className}
        />
      );
    },
  ],
  [
    "MultiSelect",
    function MultiPart({ label, name, commit, className }) {
      const [value, setValue] = useState<string[]>(["food"]);
      return (
        <MultiSelect<string>
          label={label}
          aria-label={label ? undefined : name}
          commit={commit}
          value={value}
          onChange={setValue}
          options={PART_OPTIONS}
          className={className}
        />
      );
    },
  ],
];

/** The three ways a field stands in a row: labelled, labelled with `commit` (in its lock's
 *  frame), and unlabelled with `commit`. */
const PART_SPECIMENS: { key: string; label?: string; commit?: true }[] = [
  { key: "labelled", label: "Field" },
  { key: "commit", label: "Field", commit: true },
  { key: "bare", commit: true },
];

/**
 * Every field family with an absolute part, in a flex row and in a grid row, beside a
 * field whose two-line hint makes the row taller. The size sweep measures each part
 * against its control's middle here at every text size (OFF-CENTRE, `data-field-part`).
 */
export function FieldPartsCentredDemo() {
  const neighbour = <Input label="Note" defaultValue="" hint="A hint that runs to a second line under its field." />;
  return (
    <Example
      label="Every field's parts on its control's middle"
      hint="a chevron, a clear ×, a reveal toggle, a calendar glyph or an end track stays on its control's middle in a row a neighbour makes taller"
    >
      <div className="space-y-6">
        {(["flex", "grid"] as const).map((layout) => (
          <div key={layout} className="space-y-3">
            <p className="text-sm font-medium text-primary">{layout === "flex" ? "In a flex row" : "In a grid row"}</p>
            {PART_FAMILIES.map(([family, Specimen]) =>
              PART_SPECIMENS.map(({ key, label, commit }) =>
                layout === "flex" ? (
                  <div key={`${family}-${key}`} className="flex gap-3">
                    <Specimen label={label} name={family} commit={commit} className="min-w-0 flex-1" />
                    <div className="w-24 shrink-0">{neighbour}</div>
                  </div>
                ) : (
                  <div key={`${family}-${key}`} className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
                    <Specimen label={label} name={family} commit={commit} />
                    {neighbour}
                  </div>
                ),
              ),
            )}
          </div>
        ))}
      </div>
      <Note>
        Each row: a field, labelled, labelled with {code("commit")} (in its lock&apos;s frame) or named by{" "}
        {code("aria-label")} alone, beside a field with a hint under it. A field with no hint keeps a box of its own
        height ({code("FIELD_BOX")}), so the row does not stretch it, and its parts stay on the control&apos;s middle
        whether they hang off the field&apos;s box, a box round the input, or the trigger itself.
      </Note>
    </Example>
  );
}
