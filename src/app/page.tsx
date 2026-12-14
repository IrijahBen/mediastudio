import Link from 'next/link';

export default function Home() {
  return (
    <main className="page">
      <h1>Media Studio</h1>
      <p className="lede">Fill in the details, pick a size, download. Posts for Instagram, X, Facebook and LinkedIn — portrait or landscape — and embroidered patches from your own pictures.</p>
      <div className="hero">
        <section className="tool">
          <h2>Post studio</h2>
          <p>Seventeen templates for news, events, hiring, quotes, greetings and brand posts. Add your copy and pictures; text fits itself to the layout. Export PNG, JPG or SVG in every size at once.</p>
          <Link className="btn primary" href="/studio">Open studio</Link>
        </section>
        <section className="tool">
          <h2>Batch</h2>
          <p>Make many designs of the same type in one go: paste a spreadsheet or drop in a folder of photos, then download everything as a single ZIP.</p>
          <Link className="btn primary" href="/batch">Open batch</Link>
        </section>
        <section className="tool">
          <h2>Patcher</h2>
          <p>Upload a picture or SVG, choose a patch shape, add the lettering you want sewn on it, and get an embroidered preview plus DST and EXP machine files.</p>
          <Link className="btn primary" href="/patcher">Open patcher</Link>
        </section>
        <section className="tool">
          <h2>Library</h2>
          <p>Saved designs, patch projects and every image you have uploaded. Images live in <code>/public/uploads</code>.</p>
          <Link className="btn" href="/library">Browse library</Link>
        </section>
      </div>
    </main>
  );
}
