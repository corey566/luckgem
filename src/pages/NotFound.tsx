import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return <main className="ref-page"><section className="ref-shell ref-page-hero"><div><span className="ref-kicker">404 / NOT FOUND</span><h1>This page is not in the collection.</h1></div><div><p>The link may be old, private or no longer published.</p><div className="ref-actions"><Link className="ref-pill-button dark" to="/">Home <ArrowRight /></Link><Link className="ref-text-link" to="/designs">Jewellery</Link></div></div></section></main>;
}
