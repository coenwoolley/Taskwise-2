import Link from "next/link";
import Image from "next/image";
import { Sparkles } from "lucide-react";

type LogoProps = {
  href?: string;
  className?: string;
  showWordmark?: boolean;
};

/**
 * Site logo. When you have your Taskwise logo asset:
 * 1. Add it as public/logo.png (or .svg)
 * 2. Uncomment the Image block below and remove the Sparkles fallback
 */
const HAS_LOGO_IMAGE = false; // set true once public/logo.png (or .svg) exists

export function Logo({ href = "/", className = "", showWordmark = true }: LogoProps) {
  const content = (
    <>
      {HAS_LOGO_IMAGE ? (
        <Image
          src="/logo.png"
          alt="Taskwise"
          width={32}
          height={32}
          className="rounded-lg"
        />
      ) : (
        <span className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </span>
      )}
      {showWordmark && <span>Taskwise</span>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={`flex items-center gap-2 font-semibold text-lg text-[var(--text)] ${className}`}>
        {content}
      </Link>
    );
  }
  return (
    <span className={`flex items-center gap-2 font-semibold text-lg text-[var(--text)] ${className}`}>
      {content}
    </span>
  );
}
