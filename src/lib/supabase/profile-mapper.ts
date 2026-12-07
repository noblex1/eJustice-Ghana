/**
 * Row → Profile mapping for the Supabase `profiles` table.
 * The database stores snake_case; the app domain is camelCase.
 */
import "server-only";
import type { Profile, Role } from "../types";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  court_id: string | null;
  phone: string | null;
  status: "active" | "suspended";
  created_at: string;
  photo_url: string | null;
  must_change_password: boolean;
}

export function profileFromRow(row: ProfileRow, courtIds?: string[]): Profile {
  const affiliations = courtIds?.filter(Boolean) ?? [];
  const primary = row.court_id ?? affiliations[0];
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    courtId: primary,
    // All affiliations (primary first). Permission checks use the union,
    // so officials serving several registries see each of them.
    courtIds: affiliations.length > 0 ? [primary, ...affiliations.filter((id) => id !== primary)] : undefined,
    phone: row.phone ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    photoUrl: row.photo_url ?? undefined,
    mustChangePassword: row.must_change_password,
  };
}

/** Metadata payload attached to `auth.signUp` options.data; consumed by
 *  the on_auth_user_created provisioning trigger (migration 0009). */
export interface SignupMetadata {
  full_name: string;
  phone: string;
  role: "party" | "lawyer";
  bar_number?: string;
  practice?: string;
  region?: string;
  town?: string;
  areas?: string[];
  called_year?: number;
  photo_url?: string;
}
