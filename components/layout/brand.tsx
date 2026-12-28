import { Sprout } from "lucide-react";

type BrandProps = {
  className?: string;
  nameClassName?: string;
};

export function Brand({ className, nameClassName }: BrandProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className ?? ""}`}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
        <Sprout aria-hidden="true" className="size-5" />
      </span>
      <span
        className={`font-heading text-lg font-bold text-foreground ${nameClassName ?? ""}`}
      >
        StuntEdu
      </span>
    </span>
  );
}
