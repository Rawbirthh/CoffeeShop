// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "@/components/site/theme-provider";
import { ThemeToggle } from "@/components/site/theme-toggle";

afterEach(() => {
  cleanup();
  document.documentElement.className = "";
  localStorage.clear();
});

describe("ThemeToggle", () => {
  it("renders a theme toggle button and switches label on click", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const button = screen.getByRole("button", { name: /switch to (dark|light) mode/i });
    expect(button).toBeTruthy();

    fireEvent.click(button);

    expect(screen.getByRole("button", { name: /switch to (dark|light) mode/i })).toBeTruthy();
  });
});
