"use client";

import { Button } from "@/components/ui/button";

/** Prints the receipt view (the surrounding chrome is hidden via print CSS). */
export function PrintReceiptButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      Print receipt
    </Button>
  );
}
