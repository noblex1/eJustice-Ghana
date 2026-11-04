import { Phone, Mail, MessageCircle, MapPin, Clock } from "lucide-react";

export const metadata = { title: "Contact Us" };

const CONTACT_METHODS = [
  {
    icon: Phone,
    label: "Phone",
    value: "+233 24 160 0434",
    href: "tel:+233241600434",
    description: "Call us directly",
    color: "from-blue-500/10 to-blue-500/5",
    iconColor: "text-blue-600",
    hoverBorder: "hover:border-blue-500/40",
    hoverShadow: "hover:shadow-blue-500/10",
  },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    value: "+233 24 160 0434",
    href: "https://wa.me/233241600434",
    description: "Message us on WhatsApp",
    color: "from-green-500/10 to-green-500/5",
    iconColor: "text-green-600",
    hoverBorder: "hover:border-green-500/40",
    hoverShadow: "hover:shadow-green-500/10",
  },
  {
    icon: Mail,
    label: "Email",
    value: "sharifiddrisu156@gmail.com",
    href: "mailto:sharifiddrisu156@gmail.com",
    description: "Send us an email",
    color: "from-gold/10 to-gold/5",
    iconColor: "text-gold",
    hoverBorder: "hover:border-gold/40",
    hoverShadow: "hover:shadow-gold/10",
  },
];

export default function ContactPage() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Contact Us
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Get in touch with the eJustice Ghana team. We're here to assist with your inquiries.
          </p>
        </div>
      </section>

      <div className="min-h-screen bg-gradient-to-br from-paper via-white to-paper-shade">
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-12 md:py-16">

        {/* Contact Methods */}
        <div className="mb-16 grid gap-8 md:grid-cols-3">
          {CONTACT_METHODS.map((method) => {
            const Icon = method.icon;
            return (
              <a
                key={method.label}
                href={method.href}
                target={method.label === "WhatsApp" ? "_blank" : undefined}
                rel={method.label === "WhatsApp" ? "noopener noreferrer" : undefined}
                className={`group overflow-hidden rounded-3xl border border-line/30 bg-gradient-to-br ${method.color} p-10 shadow-xl shadow-ink/5 transition-all duration-300 ${method.hoverBorder} hover:scale-105 hover:shadow-2xl ${method.hoverShadow}`}
              >
                <div className="flex flex-col items-center text-center">
                  <div className={`flex size-20 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-black/5 transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}>
                    <Icon className={`size-10 ${method.iconColor}`} strokeWidth={1.5} />
                  </div>
                  <p className="mt-6 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                    {method.description}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-normal text-ink">
                    {method.label}
                  </h3>
                  <p className="mt-3 font-sans text-[15px] leading-relaxed text-muted">
                    {method.value}
                  </p>
                </div>
              </a>
            );
          })}
        </div>

        {/* Information Cards */}
        <div className="grid gap-8 md:grid-cols-2">
          {/* Office Hours */}
          <div className="overflow-hidden rounded-2xl border border-line/30 bg-white shadow-lg shadow-ink/5">
            <div className="border-b border-line/30 bg-gradient-to-br from-paper/50 to-white p-8">
              <div className="flex items-center gap-4">
                <div className="flex size-14 items-center justify-center rounded-xl bg-gradient-to-br from-gold/10 to-gold/5 ring-1 ring-gold/20">
                  <Clock className="size-7 text-gold" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-normal text-ink">
                    Office Hours
                  </h2>
                  <p className="mt-1 font-sans text-[14px] text-muted">
                    Available to assist you
                  </p>
                </div>
              </div>
            </div>
            <div className="p-8">
              <div className="space-y-4 font-sans text-[15px]">
                <div className="flex justify-between">
                  <span className="text-muted">Monday - Friday</span>
                  <span className="font-medium text-ink">8:00 AM - 5:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Saturday</span>
                  <span className="font-medium text-ink">9:00 AM - 2:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Sunday</span>
                  <span className="font-medium text-ink">Closed</span>
                </div>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="overflow-hidden rounded-2xl border border-line/30 bg-white shadow-lg shadow-ink/5">
            <div className="border-b border-line/30 bg-gradient-to-br from-paper/50 to-white p-8">
              <div className="flex items-center gap-4">
                <div className="flex size-14 items-center justify-center rounded-xl bg-gradient-to-br from-gold/10 to-gold/5 ring-1 ring-gold/20">
                  <MapPin className="size-7 text-gold" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-normal text-ink">
                    Location
                  </h2>
                  <p className="mt-1 font-sans text-[14px] text-muted">
                    Find us here
                  </p>
                </div>
              </div>
            </div>
            <div className="p-8">
              <p className="font-sans text-[15px] leading-relaxed text-muted">
                eJustice Ghana<br />
                Digital Justice Platform<br />
                Accra, Ghana
              </p>
              <p className="mt-4 font-sans text-[14px] leading-relaxed text-muted">
                Serving all 16 regions of Ghana through our digital infrastructure.
              </p>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <section className="mt-16 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-ink via-ink-raise to-ink shadow-2xl shadow-ink/20">
          <div className="p-10 md:p-14">
            <h2 className="font-display text-3xl font-normal text-white md:text-4xl">
              Need Assistance?
            </h2>
            <p className="mt-4 max-w-2xl font-sans text-[15px] leading-relaxed text-white/75">
              For technical support, filing assistance, or general inquiries about the eJustice Ghana platform, 
              reach out through any of the contact methods above. Our team is committed to providing prompt and 
              professional support.
            </p>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                {
                  title: "Technical Support",
                  description: "Platform and filing assistance",
                },
                {
                  title: "General Inquiries",
                  description: "Questions about our services",
                },
                {
                  title: "Professional Services",
                  description: "Legal professional registration",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
                >
                  <h3 className="font-display text-lg font-normal text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 font-sans text-[14px] leading-relaxed text-white/70">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Response Time Notice */}
        <aside className="mt-12 rounded-2xl border border-gold/20 bg-gradient-to-br from-white to-paper p-8 text-center shadow-xl shadow-gold/5">
          <p className="font-sans text-[15px] leading-relaxed text-muted">
            <span className="font-medium text-ink">Response Time:</span> We typically respond to all inquiries within 
            24-48 hours during business days. For urgent matters, please call or WhatsApp directly.
          </p>
        </aside>
      </div>
    </div>
    </>
  );
}
