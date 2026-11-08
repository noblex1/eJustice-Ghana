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
      <main id="main-content" className="relative flex min-h-svh flex-1 flex-col">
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

        {/* Content — vertically centred in the space below the overlay header.
            The header floats (absolute/fixed), so top padding—not a shorter
            min-height—reserves its space. Header height ≈ 80px (12 + 56 + 12). */}
        <div className="relative z-10 flex w-full flex-1 items-center justify-center px-5 pb-10 pt-[92px] md:px-8 md:pt-[100px]">
          <div className="w-full max-w-lg">{children}</div>
        </div>
      </main>
    </>
  );
}
