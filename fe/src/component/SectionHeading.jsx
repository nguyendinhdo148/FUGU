import { cn } from "@/lib/utils";

/**
 * Shared luxury section heading: gold eyebrow flanked by hairlines,
 * display serif title and a small diamond ornament.
 */
export const SectionHeading = ({
  eyebrow,
  title,
  subtitle,
  as = "h2",
  className,
  titleClassName,
  titleProps,
}) => {
  const Tag = as;
  return (
  <header className={cn("reveal text-center mb-10 md:mb-14", className)}>
    {eyebrow && (
      <div className="flex items-center justify-center gap-3 md:gap-4 mb-4 md:mb-5">
        <span
          className="h-px w-10 md:w-16 bg-gradient-to-r from-transparent to-primary/70"
          aria-hidden="true"
        />
        <span className="lux-eyebrow">{eyebrow}</span>
        <span
          className="h-px w-10 md:w-16 bg-gradient-to-l from-transparent to-primary/70"
          aria-hidden="true"
        />
      </div>
    )}

    <Tag
      className={cn(
        "font-serif font-medium text-foreground tracking-tight leading-[1.02]",
        "text-4xl md:text-5xl lg:text-6xl",
        titleClassName
      )}
      {...titleProps}
    >
      {title}
    </Tag>

    {subtitle && (
      <p className="mt-4 md:mt-5 max-w-xl mx-auto text-sm md:text-base text-muted-foreground font-light leading-relaxed">
        {subtitle}
      </p>
    )}

    <Ornament className="mt-5 md:mt-6" />
  </header>
  );
};

export const Ornament = ({ className }) => (
  <div
    className={cn("flex items-center justify-center gap-2 text-primary/70", className)}
    aria-hidden="true"
  >
    <span className="h-px w-6 bg-current opacity-60" />
    <span className="block h-1.5 w-1.5 rotate-45 border border-current" />
    <span className="block h-2 w-2 rotate-45 bg-current" />
    <span className="block h-1.5 w-1.5 rotate-45 border border-current" />
    <span className="h-px w-6 bg-current opacity-60" />
  </div>
);
