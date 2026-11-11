import { getSessionUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { AiAssistant } from "@/components/site/ai-assistant";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  return (
    <>
      <SiteHeader signedIn={!!user} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <AiAssistant />
    </>
  );
}
