import { useEffect, useState, type ReactNode } from "react";
import { FeatureIcon, PocaBearHero, PocaBrand } from "./PocaBrand";
import { POCA_FEATURES } from "../constants/pocaFeatures";

type AuthLayoutProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const [activeFeature, setActiveFeature] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveFeature((current) => (current + 1) % POCA_FEATURES.length);
    }, 3200);

    return () => window.clearInterval(intervalId);
  }, []);

  const feature = POCA_FEATURES[activeFeature];

  return (
    <div className="auth-scene">
      <div className="auth-orb left-[-8rem] top-[-4rem] h-72 w-72 animate-drift bg-poca-300/40" />
      <div
        className="auth-orb bottom-[-6rem] right-[-4rem] h-80 w-80 animate-drift bg-sky-300/35"
        style={{ animationDelay: "-6s" }}
      />
      <div
        className="auth-orb right-1/3 top-1/3 h-56 w-56 animate-drift bg-blue-200/30"
        style={{ animationDelay: "-12s" }}
      />

      <header className="absolute left-0 top-0 z-20 px-5 py-5 sm:px-8">
        <PocaBrand variant="dark" size="md" />
      </header>

      <div className="relative z-10 flex min-h-screen flex-col pt-24 lg:grid lg:grid-cols-[1.05fr_0.95fr] lg:pt-20">
        <section className="hidden flex-col justify-center px-8 pb-8 lg:flex xl:px-14">
          <div className="animate-fade-up">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-poca-700/80">
              Calm care, organized
            </p>
            <h2 className="mt-3 max-w-lg text-4xl font-bold leading-tight tracking-tight text-poca-900">
              A gentle place to hold your oncology journey.
            </h2>
          </div>

          <div className="mt-10 flex items-center gap-8">
            <PocaBearHero className="h-28 w-auto xl:h-32" />

            <div className="min-h-[140px] flex-1">
              <div
                key={feature.title}
                className="surface-card animate-fade-up border-poca-100/80 p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-poca-100 p-2.5 text-poca-700">
                    <FeatureIcon icon={feature.icon} />
                  </span>
                  <div>
                    <p className="font-semibold text-poca-900">{feature.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{feature.description}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                {POCA_FEATURES.map((item, index) => (
                  <span
                    key={item.title}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      index === activeFeature ? "w-8 bg-poca-500" : "w-2 bg-poca-200"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center px-4 pb-10 sm:px-8 lg:pb-16">
          <div className="w-full max-w-md animate-fade-up">
            <div className="mb-6 flex justify-center lg:hidden">
              <PocaBearHero className="h-24 w-auto" />
            </div>

            <div className="surface-card border-poca-100/70 p-6 shadow-glow sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight text-poca-900">{title}</h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{subtitle}</p>
              )}
              <div className={subtitle ? "mt-6" : "mt-5"}>{children}</div>
            </div>

            {footer && <div className="mt-5 text-center">{footer}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}

type FieldProps = {
  label: string;
  children: ReactNode;
};

export function Field({ label, children }: FieldProps) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
