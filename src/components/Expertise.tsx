import { skillCategories } from '@/data/content';
import { useReveal } from '@/hooks/useReveal';

export default function Expertise() {
  const ref = useReveal<HTMLElement>();

  return (
    <section
      id="expertise"
      ref={ref}
      className="relative py-24 md:py-32 px-6 md:px-16 lg:px-24"
    >
      <div className="max-w-5xl mx-auto">
        <div className="reveal reveal-up">
          <p className="text-crimson text-sm font-medium tracking-[0.2em] uppercase mb-3">
            01 — Expertise
          </p>
          <h2 className="font-display font-bold text-white text-4xl sm:text-5xl mb-12">
            Skills &amp; <span className="text-crimson">Interests</span>
          </h2>
          <div id="expertise-eyes-target" className="flex h-0 justify-end" aria-hidden="true" />
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {skillCategories.map((cat, idx) => (
            <div
              key={cat.category}
              className="reveal reveal-up glass glass-hover rounded-sm p-8"
              style={{ transitionDelay: `${idx * 0.1}s` }}
            >
              <h3 className="font-display font-semibold text-warmwhite text-xl mb-6">
                {cat.category}
              </h3>
              <div className="flex flex-wrap gap-3">
                {cat.skills.map((skill) => (
                  <div
                    key={skill.name}
                    className="group flex items-center gap-2 px-4 py-2.5 bg-black/40 border border-warmwhite/10 rounded-sm hover:border-crimson/40 transition-all duration-300"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-crimson group-hover:bg-rose transition-colors" />
                    <span className="text-warmwhite/80 text-sm font-medium group-hover:text-white transition-colors">
                      {skill.name}
                    </span>
                    {skill.note && (
                      <span className="text-rose/60 text-xs font-normal">{skill.note}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}