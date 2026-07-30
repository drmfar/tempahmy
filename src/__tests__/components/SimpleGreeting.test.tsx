import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

function SimpleGreeting({ name }: { name: string }) {
  return <h1>Hello, {name}!</h1>;
}

describe("React + jsdom rendering", () => {
  it("renders a component", () => {
    render(<SimpleGreeting name="World" />);
    expect(screen.getByRole("heading")).toHaveTextContent("Hello, World!");
  });

  it("asserts with jest-dom matchers", () => {
    render(<SimpleGreeting name="Vitest" />);
    const heading = screen.getByText("Hello, Vitest!");
    expect(heading).toBeInTheDocument();
    expect(heading).not.toHaveClass("not-a-real-class");
  });
});
