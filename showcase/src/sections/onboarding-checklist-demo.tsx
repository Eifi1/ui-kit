import { useState } from "react";
import { OnboardingChecklist, Switch, createMemoryStorage } from "@eifi1/ui-kit";
import { Example, Note, code } from "../lib/section";

/** Where this demo keeps "Hide" (0.72's `storage`): the page's memory, as a shared-computer
 *  session would, so it lasts as long as the page and never reaches the device. */
const PAGE_MEMORY = createMemoryStorage();
const DISMISS_KEY = "showcase.onboarding";

/**
 * "Getting started": keksdose's setup checklist as the kit's card. The switches stand in for
 * the app's data — an account exists, a transaction exists, money is assigned — which is
 * what ticks a step; the card has no box to tick by hand.
 */
export function OnboardingChecklistDemo() {
  const [account, setAccount] = useState(true);
  const [transaction, setTransaction] = useState(false);
  const [assigned, setAssigned] = useState(false);
  const [opened, setOpened] = useState(0);
  const [run, setRun] = useState(0);
  return (
    <Example
      label="OnboardingChecklist — the first steps, ticked by the app's data"
      hint="the next step is the call to action; gone once all are done, or hidden on this device"
    >
      <div className="grid max-w-4xl gap-4 lg:grid-cols-[1fr_16rem]">
        <OnboardingChecklist
          key={run}
          headingAs="h4"
          dismissStorageKey={DISMISS_KEY}
          storage={PAGE_MEMORY}
          description="Three things, and your budget is ready."
          steps={[
            {
              id: "account",
              title: "Create an account",
              description: "Where your money is: a current account, cash, a card.",
              done: account,
              action: "#account",
            },
            {
              id: "transaction",
              title: "Add a transaction",
              description: "Something you paid or received.",
              done: transaction,
              action: () => setOpened((n) => n + 1),
              actionLabel: "Add one",
            },
            {
              id: "assign",
              title: "Assign money",
              description: "Give every franc a job in the budget.",
              done: assigned,
              action: "#budget",
            },
          ]}
          extras={
            <p className="text-xs text-muted">
              Next, if you like: <a href="#import">import from your bank</a> · <a href="#share">share the budget</a>
            </p>
          }
        />
        <div className="space-y-2">
          <Switch label="An account exists" checked={account} onCheckedChange={setAccount} />
          <Switch label="A transaction exists" checked={transaction} onCheckedChange={setTransaction} />
          <Switch label="Money is assigned" checked={assigned} onCheckedChange={setAssigned} />
          <p className="text-xs text-muted">"Add one" pressed: {opened}×</p>
          <button
            type="button"
            className="text-xs underline"
            onClick={() => {
              PAGE_MEMORY.removeItem(DISMISS_KEY);
              setRun((n) => n + 1);
            }}
          >
            Show it again after Hide
          </button>
        </div>
      </div>
      <Note>
        Each step&apos;s {code("done")} is the app&apos;s answer from its data, never a box the reader ticks, so the
        card cannot say something is done that is not. A step&apos;s {code("action")} is a path (a router link) or a
        function (open the editor). {code("dismissStorageKey")} keeps "Hide" on this device — put the account&apos;s id
        in it for one card per account and device — and "Reset this device&apos;s settings" removes it and brings the
        card back; {code("null")} keeps it for the page. Since 0.72 the key is written when "Hide" is pressed and at no
        other time, in {code("localStorage")} unless {code("storage")} hands over another {code("Storage")}: this card
        passes {code("createMemoryStorage()")}, as a shared-computer session would, so "Hide" lasts as long as the page
        and never reaches the device. Once every step is done the card is gone ({code("hideWhenDone")}).
      </Note>
    </Example>
  );
}
