import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { CountdownDisplay } from "@/components/home/CountdownDisplay";

describe("CountdownDisplay", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows positive date-based countdown before 26 Feb 2027 IST without inventing start time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-02-20T06:00:00Z")); // 20 Feb 2027 IST -> 6 days left
    render(<CountdownDisplay />);
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText(/Start time to be announced/i)).toBeInTheDocument();
  });

  it("shows event-day state on 26 February 2027 IST", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-02-26T05:00:00Z"));
    render(<CountdownDisplay />);
    expect(screen.getByText(/taking place today/i)).toBeInTheDocument();
  });

  it("shows completed state after 27 February 2027 IST with zero negative numbers", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-03-01T05:00:00Z"));
    render(<CountdownDisplay />);
    expect(screen.getByText(/has concluded/i)).toBeInTheDocument();
    expect(screen.queryByText(/-\d+/)).not.toBeInTheDocument();
  });
});
