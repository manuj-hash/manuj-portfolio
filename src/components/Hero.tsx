import { Github, Linkedin } from 'lucide-react';
import { socials } from '@/data/content';

export default function Hero() {
  const scrollTo = (href: string) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center px-6 md:px-12 lg:px-20 pt-24 pb-16"
    >
      <div className="w-full max-w-6xl mx-auto">
        {/* LEFT — profile content */}
        <div className="max-w-xl">
          {/* Profile photo */}
          <div
            className="mb-8 animate-fade-in"
            style={{ opacity: 0 }}
          >
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52">
              <div className="absolute inset-0 rounded-full overflow-hidden">
                <img
                  src="/IMG_20261126_222327.png"
                  alt="MANUJ U."
                  className="w-full h-full object-cover grayscale"
                />
              </div>
            </div>
          </div>

          {/* Social icons */}
          <div
            className="flex gap-4 mb-5 animate-fade-in"
            style={{ opacity: 0, animationDelay: '0.05s' }}
          >
            <a
              href={socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-warmwhite/50 hover:text-rose transition-colors duration-300"
              aria-label="GitHub"
            >
              <Github size={20} />
            </a>
            <a
              href={socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-warmwhite/50 hover:text-rose transition-colors duration-300"
              aria-label="LinkedIn"
            >
              <Linkedin size={20} />
            </a>
          </div>

          {/* Name */}
          <h1
            className="font-display font-bold text-white leading-[0.95] tracking-tight text-5xl sm:text-7xl lg:text-8xl animate-fade-up"
            style={{ animationDelay: '0.15s', opacity: 0 }}
          >
            MANUJ U.
          </h1>

          {/* Tagline */}
          <p
            className="mt-4 text-xl sm:text-2xl text-warmwhite/80 font-display font-medium animate-fade-up"
            style={{ animationDelay: '0.3s', opacity: 0 }}
          >
            Developer. <span className="text-crimson">AI Enthusiast.</span>
          </p>

          {/* Description */}
          <p
            className="mt-6 text-base sm:text-lg text-warmwhite/55 max-w-md leading-relaxed animate-fade-up"
            style={{ animationDelay: '0.45s', opacity: 0 }}
          >
            Creating software today. Exploring intelligent technology for tomorrow.
          </p>

          {/* Buttons */}
          <div
            className="mt-8 flex flex-col sm:flex-row gap-4 animate-fade-up"
            style={{ animationDelay: '0.6s', opacity: 0 }}
          >
            <button
              onClick={() => scrollTo('#projects')}
              className="px-7 py-3.5 bg-crimson text-white text-sm font-medium tracking-wide rounded-sm hover:bg-ruby transition-all duration-300 hover:shadow-lg hover:shadow-crimson/30"
            >
              View My Work
            </button>
            <button
              onClick={() => scrollTo('#contact')}
              className="px-7 py-3.5 border border-warmwhite/20 text-warmwhite text-sm font-medium tracking-wide rounded-sm hover:border-rose hover:text-rose transition-all duration-300"
            >
              Let's Connect
            </button>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden lg:block">
        <div className="w-px h-12 bg-gradient-to-b from-transparent via-crimson to-transparent animate-pulse" />
      </div>
    </section>
  );
}
