import { lazy, Suspense } from 'react';
import { ArrowDownRight, ArrowUpRight, Github, Linkedin } from 'lucide-react';
import { socials } from '@/data/content';

const Background3D = lazy(() => import('@/components/Background3D'));

interface HeroProps {
  animateBackground?: boolean;
  mobile?: boolean;
}

export default function Hero({ animateBackground = true, mobile = false }: HeroProps) {
  const scrollTo = (href: string) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(href)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-black px-6 pb-16 pt-24 sm:px-10 md:px-14 lg:px-20"
    >
      <Suspense fallback={null}>
        <Background3D animate={animateBackground} mobile={mobile} />
      </Suspense>

      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-black via-black/85 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/35 via-transparent to-black/20" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-col items-center gap-7 text-center sm:flex-row sm:gap-9 sm:text-left lg:gap-12">
        <div className="hero-enter relative h-32 w-32 shrink-0 overflow-hidden rounded-full bg-white/5 sm:h-36 sm:w-36 lg:h-44 lg:w-44">
          <img
            src="/IMG_20261126_222327.png"
            alt="Portrait of Manuj U."
            className="h-full w-full object-cover grayscale"
          />
        </div>

        <div className="min-w-0">
          <div className="hero-enter hero-enter--social mb-4 flex items-center justify-center gap-4 sm:justify-start">
            <a
              href={socials.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile (opens in a new tab)"
              className="text-white/85 transition-colors duration-300 hover:text-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              <Github size={21} strokeWidth={2.2} />
            </a>
            <a
              href={socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile (opens in a new tab)"
              className="text-white/85 transition-colors duration-300 hover:text-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              <Linkedin size={21} strokeWidth={2.2} />
            </a>
          </div>

          <h1 className="hero-enter hero-enter--title font-display text-[clamp(3.2rem,8vw,7.2rem)] font-semibold leading-[0.95] tracking-[-0.075em] text-white">
            MANUJ <span className="text-gradient-crimson">U.</span>
          </h1>

          <p className="hero-enter hero-enter--sub mt-4 inline-block font-display text-lg font-medium tracking-[-0.025em] text-warmwhite/90 sm:text-xl lg:text-2xl">
            Developer. <span className="text-rose">AI Enthusiast.</span>
          </p>

          <p className="hero-enter hero-enter--copy mt-4 max-w-lg text-sm leading-7 text-warmwhite/65 sm:text-base">
            Creating software today. Exploring intelligent technology for tomorrow.
          </p>

          <div className="hero-enter hero-enter--actions mt-7 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <button
              onClick={() => scrollTo('#projects')}
              className="group inline-flex min-h-12 items-center gap-2 rounded-sm border border-crimson bg-crimson px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:border-rose hover:bg-rose hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              View My Work
              <ArrowDownRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>
            <button
              onClick={() => scrollTo('#contact')}
              className="group inline-flex min-h-12 items-center gap-2 rounded-sm border border-white/25 bg-black/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:border-rose hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              Let's Connect
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-7 right-7 z-10 hidden items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-white/35 lg:flex" aria-hidden="true">
        <span>Scroll to explore</span>
        <span className="h-9 w-px bg-gradient-to-b from-rose/70 to-transparent" />
      </div>
    </section>
  );
}
