import Link from "next/link";
import { Scale } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site/site-header";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  
  return (
    <>
      <SiteHeader signedIn={!!user} />
      <main id="main-content" className="relative flex min-h-[calc(100vh-56px)] flex-1">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1505664194779-8beaceb93744?q=80&w=2670&auto=format&fit=crop"
            alt=""
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/85 to-ink/70" />
        </div>

        {/* Content - Perfectly Centered */}
        <div className="relative z-10 flex w-full items-center justify-center px-5 py-12 md:px-8">
          <div className="w-full max-w-lg">{children}</div>
        </div>
      </main>
    </>
  );
}
