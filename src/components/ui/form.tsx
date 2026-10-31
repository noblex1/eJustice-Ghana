import { cn } from "@/lib/utils";

const base =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-text placeholder:text-muted/70 shadow-[0_1px_2px_rgba(11,31,58,0.04)] transition-colors focus:border-ink/40 focus:outline-none disabled:bg-paper-shade";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, "h-11", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "min-h-28 leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        base,
        "h-11 appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%3E%3Cpath%20d%3D%22M1%201l5%205%205-5%22%20fill%3D%22none%22%20stroke%3D%22%230b1f3a%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E')] bg-[position:right_1rem_center] bg-no-repeat pr-10",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
  labelClassName,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className={cn(
          "font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink",
          labelClassName
        )}
      >
        {label}
        {required && <span className="text-gold-bright"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[13px] leading-snug text-muted">{hint}</p>}
      {error && (
        <p className="text-[13px] font-medium leading-snug text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
