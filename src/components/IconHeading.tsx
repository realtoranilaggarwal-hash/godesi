/** Bold section heading with a small round graphic, e.g. "Share me" / "See me on social media". */
export function IconHeading({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-base font-black text-slate-900">
      <span
        aria-hidden
        className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-pink-500 text-sm text-white shadow-sm"
      >
        {icon}
      </span>
      {children}
    </p>
  );
}
