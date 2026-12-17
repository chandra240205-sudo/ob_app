import Link from "next/link";

interface BackLinkProps {
  href: string;
  label: string;
}

export function BackLink({ href, label }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0B6B88] border border-slate-200 hover:border-cyan-200 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all no-underline"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="w-4 h-4 text-slate-400 group-hover:text-[#0B6B88] transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.4}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      <span>{label}</span>
    </Link>
  );
}
