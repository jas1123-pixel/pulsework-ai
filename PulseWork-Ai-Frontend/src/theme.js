// Shared design tokens for the workspace pages.
export const heading = "tracking-[-0.035em]";

// Button variants:  className={`${btn.base} ${btn.primary}`}
export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20",
  primary: "bg-brand text-white shadow-sm shadow-brand/20 hover:bg-[#285e47]",
  outline: "border border-mist/15 bg-white text-mist hover:bg-ink-soft",
  ghost: "text-mist/60 hover:bg-ink-soft hover:text-mist",
};

// Card look
export const card = "surface-card rounded-2xl";

// Look for <select>, <textarea> and date inputs
export const fieldClass =
  "w-full rounded-xl border border-mist/15 bg-white px-4 py-3 text-sm text-mist outline-none transition placeholder:text-mist/40 focus:border-brand focus:ring-4 focus:ring-brand/10 [&>option]:bg-white";
