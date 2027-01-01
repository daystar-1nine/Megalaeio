"use client";

import { useState } from "react";
import type { TicketRecord } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function TicketCard({
  ticket,
  referenceCode,
  eventName,
}: {
  ticket: TicketRecord;
  referenceCode?: string | null;
  eventName?: string | null;
}) {
  const [errorTicketId, setErrorTicketId] = useState<string | null>(null);
  const svgError = errorTicketId === ticket.id;

  return (
    <div className="border-2 border-charcoal bg-surface rounded-[4px] p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
      <div className="h-36 w-36 border-2 border-charcoal bg-white rounded-[3px] flex items-center justify-center p-2 shrink-0">
        {ticket.status === "active" && !svgError ? (
          <img
            src={`/api/tickets/${encodeURIComponent(ticket.id)}/qr.svg`}
            alt={`QR entry ticket for ${eventName || "event"} ending ${ticket.token_hint}`}
            className="h-full w-full object-contain"
            onError={() => setErrorTicketId(ticket.id)}
          />
        ) : (
          <span className="text-xs text-center text-ink-muted font-medium px-2">
            {ticket.status === "used"
              ? "Ticket checked in"
              : ticket.status === "revoked"
                ? "Ticket revoked"
                : "QR unavailable"}
          </span>
        )}
      </div>
      <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
        <StatusBadge
          status={ticket.status}
          label={
            ticket.status === "used"
              ? "Checked In"
              : ticket.status === "revoked"
                ? "Revoked"
                : "Valid Entry Pass"
          }
        />
        <p className="font-display text-lg font-bold text-charcoal">
          {eventName || "MEGALEIO 2027 Pass"}
        </p>
        {referenceCode && (
          <p className="font-mono text-xs text-ink-muted">Ref: {referenceCode}</p>
        )}
        <p className="font-mono text-xs text-ink-subtle">Token hint: ••••{ticket.token_hint}</p>
        <p className="text-xs text-ink-subtle">
          For security, this QR code contains only an opaque verification token and no personal
          email or phone data.
        </p>
      </div>
    </div>
  );
}
