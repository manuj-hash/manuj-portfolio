import { Github, ArrowUpRight } from 'lucide-react';
import { projects } from '@/data/content';
import { useReveal } from '@/hooks/useReveal';

export default function Projects() {
  const ref = useReveal<HTMLElement>();

  return (
    <section
      id="projects"
      ref={ref}
      className="relative py-24 md:py-32 px-6 md:px-16 lg:px-24"
    >
      <div className="max-w-6xl mx-auto">
        <div className="reveal reveal-up">
          <p className="text-crimson text-sm font-medium tracking-[0.2em] uppercase mb-3">
            03 — Projects
          </p>
          <h2 className="font-display font-bold text-white text-4xl sm:text-5xl mb-12">
            Selected <span className="text-crimson">Work</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {projects.map((project, idx) => (
            <div
              key={project.id}
              className="reveal reveal-up glass glass-hover rounded-sm p-8 flex flex-col"
              style={{ transitionDelay: `${idx * 0.1}s` }}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display font-bold text-white text-2xl">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-warmwhite/50 text-sm">{project.subtitle}</p>
                </div>
                <span className="shrink-0 text-xs font-medium px-3 py-1.5 bg-crimson/15 text-rose border border-crimson/25 rounded-sm">
                  {project.status}
                </span>
              </div>

              <p className="text-warmwhite/60 text-sm leading-relaxed flex-1">
                {project.description}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="text-xs text-warmwhite/45 px-2.5 py-1 bg-black/30 border border-warmwhite/8 rounded-sm"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-4 pt-5 border-t border-warmwhite/8">
                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-warmwhite/60 hover:text-rose transition-colors text-sm"
                  >
                    <Github size={16} /> GitHub
                  </a>
                )}
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-warmwhite/60 hover:text-rose transition-colors text-sm ml-auto"
                  >
                    View Project <ArrowUpRight size={16} />
                  </a>
                ) : (
                  <span className="ml-auto text-warmwhite/30 text-xs italic">
                    Link coming soon
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
