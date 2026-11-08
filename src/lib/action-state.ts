export interface ActionState {
  ok?: boolean;
  /** Created record id, where the action makes one (e.g. drafts). */
  id?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  /** Human-readable success note shown in form banners. */
  message?: string;
}
