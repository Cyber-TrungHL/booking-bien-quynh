import type { ReactNode } from 'react';
import { SceneImage } from '@/components/media/SceneImage';
import { OceanWaves, TextReveal } from '@/components/animations/Effects';
import type { SceneKind } from '@/types/models';

/** Hero gọn cho các trang danh mục. */
export function PageHero({ eyebrow, title, description, scene = 'beach', seed = 9, children }: { eyebrow: string; title: string; description?: ReactNode; scene?: SceneKind; seed?: number; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-ocean-deep pt-32 pb-28 text-white md:pb-40 lg:pb-44">
      <div className="absolute inset-0 opacity-45">
        <SceneImage scene={scene} seed={seed} className="size-full" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-navy/70 via-ocean-deep/60 to-ocean-deep/90" />
      <div className="container-x relative z-[2]">
        <p className="eyebrow text-aqua">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-semibold sm:text-6xl">
          <TextReveal text={title} trigger="mount" />
        </h1>
        {description && <p className="mt-4 max-w-2xl text-white/75">{description}</p>}
        {children}
      </div>
      <OceanWaves />
    </section>
  );
}
