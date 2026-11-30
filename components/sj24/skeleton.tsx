/**
 * Loading shapes for the public pages, shown while a page's stories load.
 * They borrow the real page classes, so they sit where the content will.
 * Shapes only, no words: the loading screen can't know the reader's language.
 */

function Bone({ w, h = 14, round = false }: { w?: string; h?: number; round?: boolean }) {
  return <span className="sj-bone" style={{ width: w, height: h, borderRadius: round ? "50%" : undefined }} />;
}

function Card({ rows = 2 }: { rows?: number }) {
  return (
    <div className="sj-bone-card">
      <span className="sj-bone sj-bone-pic" />
      <Bone w="40%" h={10} />
      {Array.from({ length: rows }, (_, i) => (
        <Bone key={i} w={i === rows - 1 ? "70%" : "100%"} h={16} />
      ))}
    </div>
  );
}

function Row() {
  return (
    <div className="sj-bone-row">
      <span className="sj-bone sj-bone-thumb" />
      <span className="sj-bone-lines">
        <Bone w="35%" h={10} />
        <Bone w="95%" h={14} />
        <Bone w="60%" h={14} />
      </span>
    </div>
  );
}

function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="sj" aria-busy="true" aria-label="Loading">
      <div className="sj-bone-top">
        <div className="sj-wrap sj-bone-bar">
          <Bone w="180px" h={12} />
          <Bone w="120px" h={12} />
        </div>
      </div>
      <div className="sj-wrap sj-bone-mast">
        <Bone w="44px" h={44} />
        <Bone w="min(320px, 50vw)" h={26} />
      </div>
      <div className="sj-wrap sj-bone-nav">
        {[56, 52, 76, 64, 92, 60, 52].map((w, i) => (
          <Bone key={i} w={`${w}px`} h={12} />
        ))}
      </div>
      <main className="sj-wrap">{children}</main>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Chrome>
      <div className="sj-hero">
        <div>
          <span className="sj-bone sj-bone-lead" />
          <Bone w="18%" h={10} />
          <Bone w="92%" h={34} />
          <Bone w="70%" h={34} />
          <Bone w="80%" h={16} />
        </div>
        <div>
          <Bone w="30%" h={10} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Row key={i} />
          ))}
        </div>
      </div>
      <div className="sj-grid-4 sj-bone-section">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} />
        ))}
      </div>
    </Chrome>
  );
}

export function ArticleSkeleton() {
  return (
    <Chrome>
      <div className="sj-article-layout">
        <div className="sj-bone-article">
          <Bone w="14%" h={10} />
          <Bone w="95%" h={40} />
          <Bone w="75%" h={40} />
          <Bone w="85%" h={18} />
          <Bone w="30%" h={12} />
          <span className="sj-bone sj-bone-lead" />
          {[100, 96, 98, 70].map((w, i) => (
            <Bone key={i} w={`${w}%`} h={16} />
          ))}
        </div>
        <div className="sj-bone-side">
          <Bone w="40%" h={10} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Bone key={i} w="100%" h={36} />
          ))}
        </div>
      </div>
    </Chrome>
  );
}

export function ListSkeleton() {
  return (
    <Chrome>
      <div className="sj-bone-section">
        <Bone w="min(280px, 60%)" h={36} />
      </div>
      <div className="sj-grid-3 sj-bone-section">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Card key={i} rows={3} />
        ))}
      </div>
    </Chrome>
  );
}
