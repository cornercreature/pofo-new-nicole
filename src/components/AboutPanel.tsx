const categories = ['Branding', 'Editorial', 'Motion', 'Digital', 'Product'];

export function AboutPanel({ isOpen }: { isOpen: boolean }) {
  return (
    <aside id="about-panel" className="about-panel" aria-label="About Nicole Sun" aria-hidden={!isOpen} inert={!isOpen}>
      <div className="about-section about-bio">
        <p>Currently Class of 2027 GD BFA at the Rhode Island School of Design and designer at RISD Design Guild. Previously all over the place, on projects with RELATED DEPARTMENT, NIKE, and UCCA.</p>
        <p>Find me at <a href="mailto:nsun0511@gmail.com">nsun0511@gmail.com</a>, or on instagram, are.na, or LinkedIn.</p>
      </div>
      <section className="about-section about-filters" aria-labelledby="about-filter-heading">
        <h2 id="about-filter-heading">FILTER</h2>
        {/* Categories remain labels until project classification is supplied. */}
        <ul>{categories.map((category) => <li key={category}>{category}</li>)}</ul>
      </section>
      <div className="about-section about-ascii">
        <p>*fun ascii here*</p>
      </div>
    </aside>
  );
}
