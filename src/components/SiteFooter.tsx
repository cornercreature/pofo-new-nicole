import { useContent } from '../data/ContentContext';
export function SiteFooter() {
  const { site } = useContent();
  return (
    <footer className="site-footer">
      {/* These are labels in the reference; behavior is awaiting specification. */}
      <span>{site.footerLeft}</span>
      <span>{site.footerRight}</span>
    </footer>
  );
}
