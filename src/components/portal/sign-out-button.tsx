"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth-actions";

/**
 * Sign-out lives inside the account menu, so it is styled as a menu item
 * rather than a button in the top bar.
 */
export function SignOutButton() {
  return (
    <form action={signOutAction} role="none">
      <button
        type="submit"
        role="menuitem"
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-[13px] font-medium text-danger transition-colors hover:bg-danger/5 focus-visible:bg-danger/5 focus-visible:outline-none"
      >
        <LogOut className="size-4" aria-hidden />
        Sign out
      </button>
    </form>
  );
}
