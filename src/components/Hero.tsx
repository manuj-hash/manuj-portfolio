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
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden px-6 pb-16 pt-24 sm:px-10 md:px-14 lg:px-20"
    >
      <Suspense fallback={null}>
        <Background3D animate={animateBackground} mobile={mobile} />
      </Suspense>

      <div className="relative z-10 mx-auto flex w-full max-w-[940px] flex-col items-center gap-6 text-center sm:flex-row sm:gap-7 sm:text-left lg:gap-8">
        <div className="hero-enter relative h-28 w-28 shrink-0 overflow-hidden rounded-full border border-white/15 bg-white/10 shadow-[0_0_50px_rgba(89,11,24,0.18)] sm:h-32 sm:w-32 lg:h-36 lg:w-36">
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
            Manuj <span className="text-gradient-crimson">U.</span>
          </h1>

          <p className="hero-enter hero-enter--sub mt-4 inline-block border-b border-rose/55 pb-2 font-display text-lg font-medium tracking-[-0.025em] text-warmwhite/85 sm:text-xl lg:text-2xl">
            Developer <span className="text-rose">·</span> AI Enthusiast
          </p>

          <p className="hero-enter hero-enter--copy mt-4 max-w-lg text-sm leading-7 text-warmwhite/58 sm:text-base">
            Creating software today. Exploring intelligent technology for tomorrow.
          </p>

          <div className="hero-enter hero-enter--actions mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 sm:justify-start">
            <button
              onClick={() => scrollTo('#projects')}
              className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:text-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              Explore projects
              <ArrowDownRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>
            <button
              onClick={() => scrollTo('#contact')}
              className="group inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-white/60 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              Get in touch
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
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
