export default function Loading() {
  return (
    <main className="feed desk" aria-busy="true" aria-label="Loading stories">
      <div className="card desk-list">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="desk-row">
            <div className="skeleton skeleton-line w-70" />
            <div className="skeleton skeleton-line w-name" />
          </div>
        ))}
      </div>
    </main>
  );
}
