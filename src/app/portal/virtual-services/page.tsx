import Link from "next/link";
import { Scale, Briefcase, Handshake, MessageSquare, TrendingUp, Clock } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { getUserConsultations } from "@/lib/queries/virtual-services";

export const metadata = { title: "Virtual Legal Services - eJustice Ghana" };

export default async function VirtualServicesPage() {
  const user = await requireActiveUser();
  
  let consultations: any[] = [];
  try {
    consultations = await getUserConsultations(user.id);
  } catch (error) {
    console.error("Error loading consultations:", error);
    // Continue with empty consultations array
  }
  
  const activeConsultations = consultations.filter((c: any) => 
    c.status === "pending" || c.status === "in_progress"
  );
  const completedConsultations = consultations.filter((c: any) => 
    c.status === "completed"
  );

  const services = [
    {
      title: "Virtual Judges",
      description: "Get legal opinions and case guidance from AI judges specialized in different court levels and practice areas.",
      icon: Scale,
      href: "/portal/virtual-services/judges",
      count: "9 Available",
      color: "from-bronze/10 to-gold/10",
      iconColor: "text-bronze",
      features: [
        "1 High Court Judge",
        "3 Court of Appeal Justices",
        "5 Supreme Court Justices",
        "Instant legal opinions",
      ]
    },
    {
      title: "Virtual Lawyers",
      description: "Consult with AI lawyers across various specializations for legal advice, case strategy, and document review.",
      icon: Briefcase,
      href: "/portal/virtual-services/lawyers",
      count: "10 Available",
      color: "from-blue-50 to-indigo-50",
      iconColor: "text-blue-600",
      features: [
        "Multiple specializations",
        "24/7 availability",
        "Affordable consultation rates",
        "Document review & drafting",
      ]
    },
    {
      title: "Virtual Mediators",
      description: "Resolve disputes through AI-powered mediation. Skilled mediators for family, commercial, and community conflicts.",
      icon: Handshake,
      href: "/portal/virtual-services/mediators",
      count: "8 Available",
      color: "from-green-50 to-emerald-50",
      iconColor: "text-green-600",
      features: [
        "Various mediation styles",
        "High settlement rates",
        "Cost-effective resolution",
        "Confidential sessions",
      ]
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-[32px] font-medium leading-tight text-ink md:text-4xl">
          Virtual Legal Services
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          Access AI-powered legal expertise 24/7 - judges, lawyers, and mediators at your service
        </p>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
              <MessageSquare className="size-6 text-bronze" />
            </div>
            <div>
              <p className="text-[13px] uppercase tracking-wider text-muted">Active</p>
              <p className="mt-0.5 font-display text-2xl font-medium text-ink">
                {activeConsultations.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-green-50 ring-1 ring-green-200">
              <TrendingUp className="size-6 text-green-600" />
            </div>
            <div>
              <p className="text-[13px] uppercase tracking-wider text-muted">Completed</p>
              <p className="mt-0.5 font-display text-2xl font-medium text-ink">
                {completedConsultations.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-blue-50 ring-1 ring-blue-200">
              <Clock className="size-6 text-blue-600" />
            </div>
            <div>
              <p className="text-[13px] uppercase tracking-wider text-muted">Total Hours</p>
              <p className="mt-0.5 font-display text-2xl font-medium text-ink">
                {consultations.reduce((acc: number, c: any) => 
                  acc + (c.duration_minutes || 0), 0
                ) / 60}h
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {services.map((service) => {
          const Icon = service.icon;
          return (
            <Link
              key={service.href}
              href={service.href}
              className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
            >
              {/* Left colored accent bar */}
              <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
              
              <div className="pl-7 pr-6 py-6">
                <div className={`flex size-16 items-center justify-center rounded-xl bg-gradient-to-br ${service.color} ring-1 ring-black/5`}>
                  <Icon className={`size-8 ${service.iconColor}`} />
                </div>

                <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-ink group-hover:text-bronze">
                  {service.title}
                </h2>

                <p className="mt-2 text-[14px] leading-relaxed text-muted">
                  {service.description}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <span className="rounded-full bg-bronze/10 px-3 py-1 font-label text-[11px] font-medium uppercase tracking-wider text-bronze ring-1 ring-bronze/20">
                    {service.count}
                  </span>
                </div>

                {/* Divider */}
                <div className="my-4 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                <ul className="space-y-2">
                  {service.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-[13px] text-muted">
                      <span className="size-1 rounded-full bg-gold" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-line bg-gradient-to-r from-paper to-white px-6 py-4 pl-8">
                <span className="font-label text-[11px] font-medium uppercase tracking-wider text-bronze group-hover:text-gold">
                  Explore Service →
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Consultations */}
      {consultations.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-medium text-ink">
              Recent Consultations
            </h2>
            <Link
              href="/portal/virtual-services/consultations"
              className="text-[13px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              View All
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {consultations.slice(0, 4).map((consultation: any) => {
              const statusColors: Record<string, string> = {
                pending: "text-yellow-600 bg-yellow-50 ring-yellow-200",
                in_progress: "text-blue-600 bg-blue-50 ring-blue-200",
                completed: "text-green-600 bg-green-50 ring-green-200",
                cancelled: "text-gray-600 bg-gray-50 ring-gray-200",
              };

              return (
                <Link
                  key={consultation.id}
                  href={`/portal/virtual-services/consultations/${consultation.id}`}
                  className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
                >
                  {/* Left colored accent bar */}
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                  
                  <div className="pl-7 pr-6 py-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="flex-1 font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze line-clamp-1">
                        {consultation.title}
                      </h3>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 font-label text-[10px] font-medium uppercase tracking-wider ring-1 ${statusColors[consultation.status]}`}>
                        {consultation.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] text-muted capitalize">
                      {consultation.service_type} • {consultation.consultation_type.replace("_", " ")}
                    </p>
                    <p className="mt-2 text-[12px] text-muted">
                      {new Date(consultation.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* CTA Section */}
      <div className="mt-8 overflow-hidden rounded-xl border border-gold/30 bg-gradient-to-br from-bronze/5 via-paper to-gold/5 p-8 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">
          Get Started with Virtual Legal Services
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
          Choose the service that fits your needs. Whether you need judicial guidance, legal representation, or dispute resolution, our AI-powered professionals are ready to assist you.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {services.map((service) => (
            <Link
              key={service.href}
              href={service.href}
              className="inline-flex items-center gap-2 rounded-lg bg-bronze px-6 py-3 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
            >
              {service.title}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
