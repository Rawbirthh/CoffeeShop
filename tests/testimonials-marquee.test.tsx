// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { useReducedMotionMock } = vi.hoisted(() => ({
  useReducedMotionMock: vi.fn(),
}));

vi.mock("motion/react", () => ({
  useReducedMotion: useReducedMotionMock,
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, priority, fill, ...rest } = props;
    void unoptimized;
    void priority;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" {...rest} />;
  },
}));

import { TestimonialsSection } from "@/components/site/testimonials-section";

const testimonials = [
  {
    id: 1,
    name: "Alex M.",
    quote: "Best latte in town.",
    roleLabel: "Regular",
    displayOrder: 0,
    imageMedia: null,
  },
  {
    id: 2,
    name: "Sam",
    quote: "Warm vibes.",
    roleLabel: "",
    displayOrder: 1,
    imageMedia: null,
  },
  {
    id: 3,
    name: "Jo",
    quote: "Great pastries.",
    roleLabel: "Neighbor",
    displayOrder: 2,
    imageMedia: null,
  },
];

describe("TestimonialsSection marquee", () => {
  beforeEach(() => {
    useReducedMotionMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders a static list with no duplicates when reduced motion is preferred", () => {
    useReducedMotionMock.mockReturnValue(true);

    const { container } = render(<TestimonialsSection testimonials={testimonials} />);

    expect(screen.getByRole("heading", { name: "What guests say" })).toBeTruthy();
    expect(screen.getAllByText("Alex M.")).toHaveLength(1);
    expect(screen.getAllByText("Sam")).toHaveLength(1);
    expect(container.querySelector(".testimonial-marquee-track")).toBeNull();
  });

  it("renders a left-to-right looping marquee when motion is allowed", () => {
    useReducedMotionMock.mockReturnValue(false);

    const { container } = render(<TestimonialsSection testimonials={testimonials} />);

    const track = container.querySelector(".testimonial-marquee-track");
    expect(track).not.toBeNull();
    expect(track?.getAttribute("data-paused")).toBe("false");

    // Two copies for a seamless loop; the clone is hidden from assistive tech.
    expect(screen.getAllByText("Alex M.")).toHaveLength(2);
    const hiddenCopies = container.querySelectorAll("[aria-hidden='true'].flex.shrink-0");
    expect(hiddenCopies).toHaveLength(1);
  });

  it("pauses on long press and resumes on release", () => {
    vi.useFakeTimers();
    useReducedMotionMock.mockReturnValue(false);

    const { container } = render(<TestimonialsSection testimonials={testimonials} />);
    const region = screen.getByLabelText("Guest testimonials. Press and hold to pause.");
    const track = container.querySelector(".testimonial-marquee-track");

    fireEvent.pointerDown(region);
    expect(track?.getAttribute("data-paused")).toBe("false");

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(track?.getAttribute("data-paused")).toBe("true");

    fireEvent.pointerUp(region);
    expect(track?.getAttribute("data-paused")).toBe("false");
  });

  it("pauses while focused for keyboard users", () => {
    useReducedMotionMock.mockReturnValue(false);

    const { container } = render(<TestimonialsSection testimonials={testimonials} />);
    const region = screen.getByLabelText("Guest testimonials. Press and hold to pause.");
    const track = container.querySelector(".testimonial-marquee-track");

    fireEvent.focus(region);
    expect(track?.getAttribute("data-paused")).toBe("true");

    fireEvent.blur(region);
    expect(track?.getAttribute("data-paused")).toBe("false");
  });
});
