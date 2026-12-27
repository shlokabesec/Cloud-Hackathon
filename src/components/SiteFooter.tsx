import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[#DDD4C4] bg-[#EFE9DD]">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-[16px] font-semibold text-[#12262E]">
            CloudWise · ABES Cloud Economics Advisor
          </p>
          <p className="mt-0.5 text-[12.5px] text-[#4E5D63]">
            Simulated pricing on the fictional ABES Cloud rate card. No real billing or paid services are used (Cloud Hackathon 2026 · 25VA302).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium text-[#35464D]">
          <Link href="/" className="hover:text-[#C44D2C] transition-colors">
            Estimator
          </Link>
          <Link href="/compare" className="hover:text-[#C44D2C] transition-colors">
            Compare Scenarios
          </Link>
          <Link href="/how-we-decide" className="hover:text-[#C44D2C] transition-colors">
            Rules & Rate Card
          </Link>
          <a
            href="/health"
            target="_blank"
            rel="noreferrer"
            className="font-mono-num text-[#196752] hover:underline"
          >
            GET /health
          </a>
        </div>
      </div>
    </footer>
  );
}
