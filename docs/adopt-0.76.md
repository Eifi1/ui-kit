# Adopting `@eifi1/ui-kit` 0.76

## 0.76.0

Three findings from phones, in two apps. Nothing is removed or renamed. Legal wording: none.

**Must change:** nothing.

- **The number pad edits at the caret.** On a phone, `NumberInput`, `AmountInput` and the fields built on them
  (`NumberField`, `MoneyField`) now take the pad's keys where the caret stands, as from a keyboard: a key inserts
  there or replaces the selection, backspace deletes the selection or the character before the caret, and the
  caret stays at the edit. Until now every digit went to the end and backspace took the last character, wherever
  the caret was. With the caret at the end nothing changes. A second decimal point in one number is still dropped.
  - An app that renders `NumberPadSheet` itself passes the new `field`, a ref to its `<input>`, to get the same.
    The text then reaches `onChange` as the key left it, unsanitized, like the input's own `onChange`. Without
    `field` the pad works at the end of the text, as before.
  - A pasted "1,234.5" in a locale with a decimal point stays 1234.5 when the pad adds a digit; it had become
    1.2345.
- **`ProcessSteps` takes `align="center"`:** side by side, each mark and its words are centred on each other, for
  a few steps with short names. The default stays `"start"`, words left-aligned under the mark, which reads better
  with times and notes of several lines. One under the other the words stand beside their mark either way.
- **A `DataTable` phone card's label stands on the first line of its value.** Label and value sat side by side, each
  centred in its row: a value of two lines (a path's dots, then a sentence) had its label between the two lines.
  They now share their first baseline; beside a chip or a one-line value the label stands where it stood.

```tsx
<ProcessSteps align="center" steps={steps} aria-label="Path of the receipt" />
```

**Check:** an app's test that puts the caret somewhere in a field and then presses the pad's keys now sees the edit
there.
