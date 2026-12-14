/**
 * Blog hero section for /blog. Concise heading + description, matching the
 * existing FileViewerHub emerald design tokens.
 */

interface BlogHeroProps {
  title: string;
  description: string;
}

export default function BlogHero({ title, description }: BlogHeroProps) {
  return (
    <section className="max-w-280 mx-auto px-margin-mobile md:px-margin-desktop pt-8 md:pt-12 pb-6 md:pb-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-on-surface leading-tight">
          {title}
        </h1>
        <p className="mt-4 text-base md:text-lg text-on-surface-variant leading-relaxed">
          {description}
        </p>
      </div>
    </section>
  );
}
