import { useEffect, useState } from 'react';
import { Check, Gem, LoaderCircle } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';

type QuoteData = {
  id: string; name: string; subject: string; itemId?: string; configuration?: Record<string, unknown>; status?: string;
  quote: { amount: number; currency: string; items?: { label: string; amount: number }[]; validUntil?: string; production?: string; deposit?: string; notes?: string };
};
function money(amount: number, currency = 'USD') { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(amount || 0)); } catch { return `${currency} ${Number(amount || 0).toLocaleString()}`; } }

export default function QuoteView() {
  const { token = '' } = useParams();
  const [data, setData] = useState<QuoteData | null>(null);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  useEffect(() => { let active = true; api<QuoteData>(`/api/quotes/${encodeURIComponent(token)}`).then((value) => { if (active) { setData(value); setAccepted(value.status === 'accepted'); } }).catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Quotation unavailable.'); }); return () => { active = false; }; }, [token]);
  async function accept() { setAccepting(true); setError(''); try { await api(`/api/quotes/${encodeURIComponent(token)}/accept`, { method: 'POST', body: '{}' }); setAccepted(true); setData((current) => current ? { ...current, status: 'accepted' } : current); } catch (err) { setError(err instanceof Error ? err.message : 'Could not accept the quotation.'); } finally { setAccepting(false); } }
  if (error && !data) return <main className="ref-quote"><section className="ref-quote-sheet ref-quote-message"><div><Gem /><span className="ref-kicker">PRIVATE LUCKGEM QUOTATION</span><h1>This quotation is unavailable.</h1><p>{error}</p></div></section></main>;
  if (!data) return <main className="ref-quote"><section className="ref-quote-sheet ref-quote-message"><div><LoaderCircle /><span className="ref-kicker">PRIVATE LUCKGEM QUOTATION</span><p>Opening your studio proposal…</p></div></section></main>;
  const config = Object.entries(data.configuration || {}).filter(([, value]) => value !== '' && value != null);
  return <main className="ref-quote"><section className="ref-quote-sheet"><header className="ref-quote-head"><div><span className="ref-kicker">PRIVATE QUOTATION / {data.id}</span><h1>{data.subject}</h1><p>Prepared for {data.name}. The requested configuration and studio pricing are kept together below.</p></div><div className="ref-quote-total"><small>Quotation</small><strong>{money(data.quote.amount, data.quote.currency)}</strong></div></header>
    {data.quote.items?.length ? <section className="ref-quote-section"><h2>Quotation components</h2>{data.quote.items.map((item, index) => <div className="ref-quote-row" key={`${item.label}-${index}`}><span>{item.label}</span><strong>{money(item.amount, data.quote.currency)}</strong></div>)}</section> : null}
    {config.length ? <section className="ref-quote-section"><h2>Your configuration</h2><div className="ref-quote-config">{config.map(([key, value]) => <span key={key}><small>{key}</small><strong>{String(value)}</strong></span>)}</div></section> : null}
    <section className="ref-quote-section"><div className="ref-quote-config"><span><small>Production</small><strong>{data.quote.production || 'Confirmed after approval'}</strong></span><span><small>Deposit</small><strong>{data.quote.deposit || 'Confirmed with the studio'}</strong></span><span><small>Valid until</small><strong>{data.quote.validUntil || 'Please confirm with the studio'}</strong></span></div>{data.quote.notes ? <p>{data.quote.notes}</p> : null}</section>
    <footer className="ref-quote-actions">{accepted ? <div className="ref-quote-accepted"><Check /><div><strong>Quotation accepted</strong><div>The studio can continue with the next approval step.</div></div></div> : <button className="ref-pill-button dark" onClick={accept} disabled={accepting}>{accepting ? 'Accepting…' : 'Accept this quotation'}</button>}{error ? <p>{error}</p> : null}<p>Accepting records your approval of this quotation. Payment or deposit instructions are confirmed separately by the studio.</p></footer>
  </section></main>;
}
