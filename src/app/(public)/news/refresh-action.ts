"use server";

import { revalidateTag } from "next/cache";
import { newsCacheTag } from "@/lib/news";

/** Manual "load latest news" — busts the 15-minute fetch cache.
 *  'max' = stale-while-revalidate: the user sees the cached feed
 *  immediately while the fresh fetch happens in the background. */
export async function refreshNewsAction(): Promise<void> {
  revalidateTag(newsCacheTag(), "max");
}
