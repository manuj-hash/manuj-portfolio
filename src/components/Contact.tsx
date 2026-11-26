import { Github, Linkedin, Code2, ChefHat } from 'lucide-react';
import { socials } from '@/data/content';
import { useReveal } from '@/hooks/useReveal';

const links = [
  { name: 'GitHub', url: socials.github, icon: Github },
  { name: 'LinkedIn', url: socials.linkedin, icon: Linkedin },
  { name: 'LeetCode', url: socials.leetcode, icon: Code2 },
  { name: 'CodeChef', url: socials.codechef, icon: ChefHat },
];

export default function Contact() {
  const ref = useReveal<HTMLElement>();

  return (
    <section
      id="contact"
      ref={ref}
      className="relative py-24 md:py-32 px-6 md:px-16 lg:px-24"
    >
      <div className="max-w-3xl mx-auto text-center">
        <div className="reveal reveal-up">
          <p className="text-crimson text-sm font-medium tracking-[0.2em] uppercase mb-3">
            04 \u2014 Contact
          </p>
          <h2 className="font-display font-bold text-white text-4xl sm:text-5xl lg:text-6xl leading-tight">
            Let's Build Something <span className="text-crimson">Meaningful.</span>
          </h2>
        </div>

        <div className="reveal reveal-up mt-12" style={{ transitionDelay: '0.15s' }}>
          <p className="text-warmwhite/55 text-base sm:text-lg mb-10">
            Open to collaboration, opportunities, and conversations about AI, software, and cryptography.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.name}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass glass-hover rounded-sm p-6 flex flex-col items-center gap-3 group"
                >
                  <Icon
                    size={28}
                    className="text-warmwhite/50 group-hover:text-rose transition-colors duration-300"
                  />
                  <span className="text-warmwhite/70 group-hover:text-white transition-colors text-sm font-medium">
                    {link.name}
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="mt-24 pt-8 border-t border-warmwhite/8 max-w-3xl mx-auto text-center">
        <p className="text-warmwhite/30 text-xs">
          MANUJ U. — Developer. AI Enthusiast.
        </p>
      </footer>
    </section>
  );
}
