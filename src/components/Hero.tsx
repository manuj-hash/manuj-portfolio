import { ArrowDownRight, ArrowUpRight, Github, Linkedin } from 'lucide-react';
import { socials } from '@/data/content';

export default function Hero() {
  const scrollTo = (href: string) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(href)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] items-center overflow-hidden px-6 pb-20 pt-28 sm:px-10 md:px-14 lg:px-20"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1320px]">
        <div className="max-w-[760px]">
          <div className="hero-enter flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.28em] text-warmwhite/50 sm:text-xs">
            <span className="h-px w-8 bg-rose/70" aria-hidden="true" />
            <span>Portfolio <span className="mx-1 text-rose/70">/</span> Developer &amp; AI enthusiast</span>
          </div>

          <h1 className="hero-enter hero-enter--title mt-7 font-display text-[clamp(4.2rem,11vw,9.5rem)] font-semibold leading-[0.82] tracking-[-0.085em] text-white">
            MANUJ <span className="text-gradient-crimson">U.</span>
          </h1>

          <div className="hero-enter hero-enter--sub mt-6 flex items-center gap-3 sm:mt-8">
            <span className="h-px w-10 bg-crimson/80" aria-hidden="true" />
            <p className="font-display text-lg font-medium tracking-[-0.02em] text-warmwhite/80 sm:text-2xl">
              Developer <span className="text-rose/80">·</span> AI Enthusiast
            </p>
          </div>

          <p className="hero-enter hero-enter--copy mt-6 max-w-xl text-sm leading-7 text-warmwhite/60 sm:text-base sm:leading-8">
            Creating software today. Exploring intelligent technology for tomorrow.
          </p>

          <div className="hero-enter hero-enter--meta mt-7 flex items-center gap-4 text-xs text-warmwhite/45 sm:text-sm">
            <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-rose/20 bg-burgundy/30">
              <img
                src="/IMG_20261126_222327.png"
                alt="Portrait of Manuj U."
                className="h-full w-full object-cover grayscale"
              />
            </span>
            <span className="max-w-[230px] leading-relaxed">
              B.Tech · Computer Science<br className="sm:hidden" /> &amp; Business Systems
            </span>
            <span className="hidden h-8 w-px bg-white/10 sm:block" aria-hidden="true" />
            <span className="hidden sm:inline">Karpagam Academy of Higher Education</span>
          </div>

          <div className="hero-enter hero-enter--actions mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <button
              onClick={() => scrollTo('#projects')}
              className="group inline-flex min-h-12 items-center justify-center gap-3 self-start border border-rose/35 bg-crimson/90 px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white transition duration-300 hover:border-rose/70 hover:bg-crimson hover:shadow-[0_12px_45px_rgba(164,22,42,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              Explore projects
              <ArrowDownRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>

            <button
              onClick={() => scrollTo('#contact')}
              className="group inline-flex min-h-10 items-center gap-2 self-start text-xs font-medium uppercase tracking-[0.16em] text-warmwhite/65 transition-colors duration-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              Let’s connect
              <ArrowUpRight size={14} className="text-rose/75 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="hero-enter hero-enter--social mt-12 flex items-center gap-5">
            <span className="mr-1 text-[10px] uppercase tracking-[0.24em] text-warmwhite/30">Find me</span>
            <a
              href={socials.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile (opens in a new tab)"
              className="text-warmwhite/45 transition-colors duration-300 hover:text-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              <Github size={18} strokeWidth={1.6} />
            </a>
            <a
              href={socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile (opens in a new tab)"
              className="text-warmwhite/45 transition-colors duration-300 hover:text-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            >
              <Linkedin size={18} strokeWidth={1.6} />
            </a>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-8 right-8 hidden items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-warmwhite/30 lg:flex" aria-hidden="true">
        <span>Scroll to explore</span>
        <span className="h-9 w-px bg-gradient-to-b from-rose/70 to-transparent" />
      </div>
    </section>
  );
}
