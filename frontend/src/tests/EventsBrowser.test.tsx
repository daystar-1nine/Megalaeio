import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import type { EventRecord } from "@/lib/types";

let mockParams = new URLSearchParams();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => mockParams,
}));

const sampleEvents: EventRecord[] = [
  {
    id: "e1",
    name: "Line Follower",
    slug: "line-follower",
    poster_group: null,
    category: null,
    short_summary: "Details TBA",
    participation_mode: "unconfirmed",
    min_team_size: null,
    max_team_size: null,
    registration_fee_minor: null,
    currency: "INR",
    requires_payment: false,
    prize_details: null,
    capacity: null,
    registration_opens_at: null,
    registration_closes_at: null,
    registration_status: "tba",
    is_published: true,
    banner_url: null,
    rulebook_url: null,
    visual_key: "line-follower",
    accent_color: "blue",
    display_order: 1,
    venue: null,
    updated_at: null,
  },
  {
    id: "e2",
    name: "Bridge It",
    slug: "bridge-it",
    poster_group: null,
    category: null,
    short_summary: "Details TBA",
    participation_mode: "unconfirmed",
    min_team_size: null,
    max_team_size: null,
    registration_fee_minor: null,
    currency: "INR",
    requires_payment: false,
    prize_details: null,
    capacity: null,
    registration_opens_at: null,
    registration_closes_at: null,
    registration_status: "open",
    is_published: true,
    banner_url: null,
    rulebook_url: null,
    visual_key: "bridge-it",
    accent_color: "yellow",
    display_order: 3,
    venue: null,
    updated_at: null,
  },
];

describe("EventsBrowser", () => {
  it("renders events and reflects URL search parameter filter", () => {
    mockParams = new URLSearchParams("q=Bridge");
    render(<EventsBrowser initialEvents={sampleEvents} initialCategories={[]} initialOk={true} />);
    expect(screen.getByText("Bridge It")).toBeInTheDocument();
    expect(screen.queryByText("Line Follower")).not.toBeInTheDocument();
    expect(screen.getByText(/Showing 1 of 2/i)).toBeInTheDocument();
  });

  it("shows honest empty state when search matches nothing", () => {
    mockParams = new URLSearchParams("q=Robowar");
    render(<EventsBrowser initialEvents={sampleEvents} initialCategories={[]} initialOk={true} />);
    expect(screen.getByText(/No competitions match your filters/i)).toBeInTheDocument();
  });

  it("shows error state when initial API fetch failed", () => {
    mockParams = new URLSearchParams();
    render(<EventsBrowser initialEvents={[]} initialCategories={[]} initialOk={false} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Unable to load events/i);
  });
});
