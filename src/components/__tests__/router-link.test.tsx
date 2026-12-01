import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";

import { routerLink } from "../router-link";
import { TextLink } from "../text-link";
import { UiKitProvider } from "../../i18n/kit-labels";

function Where() {
  const location = useLocation();
  return <output>{location.pathname}</output>;
}

describe("routerLink (0.67, A13)", () => {
  it("is the provider's link: a kit link navigates through the router, not a document load", () => {
    render(
      <MemoryRouter initialEntries={["/start"]}>
        <UiKitProvider linkComponent={routerLink}>
          <TextLink href="/units">Units</TextLink>
          <Routes>
            <Route path="*" element={<Where />} />
          </Routes>
        </UiKitProvider>
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: "Units" });
    expect(link).toHaveAttribute("href", "/units");
    fireEvent.click(link);
    expect(screen.getByRole("status")).toHaveTextContent("/units");
  });

  it("passes replace to react-router's Link, and never onto the anchor", () => {
    const routerProps = routerLink({ href: "/once", replace: true, children: "Once" }).props as Record<string, unknown>;
    expect(routerProps.to).toBe("/once");
    expect(routerProps.replace).toBe(true);
    expect(routerProps).not.toHaveProperty("href");
  });
});
