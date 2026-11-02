import { playCategories, type PlayCategory } from '../data/projects';

export function PlayCategoryMarker({ category, decorative = false }: { category: PlayCategory; decorative?: boolean }) {
  const { label, marker } = playCategories[category];

  return <img className="play-category-marker" src={marker} alt={decorative ? '' : label} title={decorative ? undefined : label} />;
}
