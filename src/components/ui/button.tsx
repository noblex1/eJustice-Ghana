import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-label text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-ink-raise",
        secondary: "border border-ink/25 bg-white text-ink hover:border-ink hover:bg-paper",
        gold: "bg-gold text-white hover:brightness-95",
        danger: "bg-danger text-white hover:brightness-95",
        ghost: "text-ink hover:bg-ink/5",
        link: "text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-ink-raise",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-10 px-5",
        lg: "h-12 px-7 text-[13px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}

export {
  buttonStyles,
};
