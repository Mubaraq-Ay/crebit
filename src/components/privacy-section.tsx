import { HugeiconsIcon } from "@hugeicons/react";
import {
  Shield01Icon,
  UserRemove01Icon,
  EyeIcon,
} from "@hugeicons/core-free-icons";
import { Reveal } from "@/components/reveal";

const PRINCIPLES = [
  {
    icon: UserRemove01Icon,
    title: "No account required",
    description:
      "You shouldn't have to create a profile, verify a phone number, or hand over bank credentials just to read your own statement.",
  },
  {
    icon: Shield01Icon,
    title: "Built around your statement",
    description:
      "Crebit is designed to work directly from exported PDF and Excel statements—read-only documents you choose to inspect.",
  },
  {
    icon: EyeIcon,
    title: "No noisy tracking",
    description:
      "This site keeps things quiet: no ad pixels, no behavioral telemetry, and no selling your attention or financial habits.",
  },
];

export function PrivacySection() {
  return (
    <section id="privacy" className="scroll-mt-24 border-t border-border py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-accent">
              Privacy philosophy
            </p>
            <h2 className="mt-3 text-[clamp(2rem,3.8vw,2.9rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
              Your finances are yours.
            </h2>
            <p className="mt-5 text-[16px] leading-[1.65] text-ink-secondary">
              Bank statements carry some of the most personal details of your
              life. Crebit is built on a simple principle: financial clarity
              shouldn&apos;t require giving up control of your data.
            </p>
          </Reveal>

          <div className="lg:col-span-7">
            <div className="divide-y divide-border border-y border-border">
              {PRINCIPLES.map((item, idx) => (
                <Reveal
                  key={item.title}
                  delay={idx * 85}
                  className="group flex gap-4 py-6 sm:gap-5 sm:py-7"
                >
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink shadow-card transition-all duration-200 group-hover:border-accent-border group-hover:bg-accent-soft group-hover:text-accent">
                    <HugeiconsIcon
                      icon={item.icon}
                      size={19}
                      strokeWidth={1.75}
                    />
                  </span>
                  <div>
                    <h3 className="text-[16.5px] font-semibold tracking-[-0.015em] text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 max-w-xl text-[15px] leading-[1.6] text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
