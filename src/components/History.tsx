import { timeline } from '@/data/content';
import { useReveal } from '@/hooks/useReveal';

export default function History() {
  const ref = useReveal<HTMLElement>();

  return (
    <section
      id="history"
      ref={ref}
      className="relative py-24 md:py-32 px-6 md:px-16 lg:px-24"
    >
      <div className="max-w-4xl mx-auto">
        <div className="reveal reveal-up">
          <p className="text-crimson text-sm font-medium tracking-[0.2em] uppercase mb-3">
            02 — History
          </p>
          <h2 className="font-display font-bold text-white text-4xl sm:text-5xl mb-12">
            Education &amp; <span className="text-crimson">Journey</span>
          </h2>
        </div>

        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-crimson/40 to-transparent md:-translate-x-1/2" />

          {timeline.map((item, idx) => (
            <div
              key={idx}
              className={`reveal reveal-up relative flex flex-col md:flex-row gap-6 md:gap-12 mb-12 ${
                idx % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
              }`}
              style={{ transitionDelay: `${idx * 0.15}s` }}
            >
              {/* Dot */}
              <div className="absolute left-4 md:left-1/2 w-3 h-3 rounded-full bg-crimson ring-4 ring-black md:-translate-x-1/2 mt-2" />

              {/* Content */}
              <div className="md:w-1/2 pl-12 md:pl-0">
                <div className="glass glass-hover rounded-sm p-7">
                  <span className="text-rose text-xs font-medium tracking-wider uppercase">
                    {item.period}
                  </span>
                  <h3 className="mt-3 font-display font-semibold text-white text-lg leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-warmwhite/60 text-sm">{item.org}</p>
                  {item.details.length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {item.details.map((d, i) => (
                        <li
                          key={i}
                          className="text-warmwhite/50 text-sm leading-relaxed flex gap-2"
                        >
                          <span className="text-crimson mt-1.5 w-1 h-1 rounded-full bg-crimson shrink-0" />
                          {d}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
