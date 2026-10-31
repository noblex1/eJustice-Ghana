import Image from "next/image";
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
          <Image
            src="/images/auth-columns.jpg"
            alt="Neoclassical columns of a courthouse facade"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>

        {/* Content - Perfectly Centered */}
        <div className="relative z-10 flex w-full items-center justify-center px-5 py-12 md:px-8">
          <div className="w-full max-w-lg">{children}</div>
        </div>
      </main>
    </>
  );
}
