import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Mail, MessageCircle, X } from 'lucide-react';
import { api, whatsappUrl } from '../lib/api';
import { useContent } from '../App';

type InquiryAction = 'general' | 'purchase' | 'custom-quote' | 'gem-custom' | 'journey';
type ItemType = 'product' | 'gem' | 'journey' | 'general';

type Props = {
  open: boolean;
  onClose: () => void;
  subject?: string;
  itemId?: string;
  itemType?: ItemType;
  requestedAction?: InquiryAction;
  configuration?: Record<string, string | number | boolean | null>;
  sourcePrice?: number;
  currency?: string;
  initialBudget?: string;
  initialNote?: string;
};

export default function QuickInquiry({
  open,
  onClose,
  subject = 'Private consultation',
  itemId = '',
  itemType = 'general',
  requestedAction = 'general',
  configuration = {},
  sourcePrice,
  currency = 'USD',
  initialBudget = '',
  initialNote = '',
}: Props) {
  const { settings } = useContent();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState('');
  const [reference, setReference] = useState('');
  const [sending, setSending] = useState(false);

  const configurationLines = useMemo(
    () => Object.entries(configuration).filter(([, value]) => value !== '' && value != null),
    [configuration],
  );

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setStatus('');
      setReference('');
      if (initialBudget) setBudget(initialBudget);
      if (initialNote) setNote(initialNote);
    }
  }, [open, initialBudget, initialNote]);

  if (!open) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setStatus('Please add your name.');
    if (!email.trim() && !phone.trim()) return setStatus('Add an email address or phone number so the studio can reply.');
    if (['custom-quote', 'gem-custom'].includes(requestedAction) && !email.trim()) return setStatus('Please add an email address so the studio can send your quotation.');

    setSending(true);
    setStatus('Sending your brief…');
    try {
      const response = await api<{ ok: boolean; id: string; mail?: { delivered?: boolean; reason?: string } }>('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          type: 'website',
          requestedAction,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject,
          message: note.trim(),
          itemId,
          itemType,
          sourcePrice: sourcePrice || undefined,
          currency,
          configuration: { ...configuration, ...(budget.trim() ? { Budget: budget.trim() } : {}), ...(deadline ? { 'Required by': deadline } : {}) },
        }),
      });
      setReference(response.id);
      setStatus(response.mail?.delivered === false
        ? 'Your enquiry is saved in the LuckGem studio. Email delivery is not configured yet, so the team will see it in Admin.'
        : 'Your enquiry has been sent to the LuckGem studio.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The enquiry could not be sent.');
    } finally {
      setSending(false);
    }
  }

  function openWhatsApp() {
    const extraLines = [...configurationLines, ...(budget.trim() ? [['Budget', budget.trim()] as [string, string]] : []), ...(deadline ? [['Required by', deadline] as [string, string]] : [])];
    const lines = extraLines.map(([key, value]) => `${key}: ${String(value)}`).join('\n');
    const message = `Hello LuckGem, I’m ${name.trim() || 'getting in touch'}.\n\nEnquiry: ${subject}\n${reference ? `Reference: ${reference}\n` : ''}${itemId ? `Item: ${itemId}\n` : ''}${lines ? `\nConfiguration\n${lines}\n` : ''}${note ? `\nNotes: ${note.trim()}` : ''}`;
    window.open(whatsappUrl(settings.whatsappNumber, message), '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-title">
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close inquiry"><X /></button>
        <span className="eyebrow">Private studio enquiry</span>
        <h2 id="quick-title">Send the brief as it is.</h2>
        <p>The studio receives the exact product or gemstone reference and any options you selected. Custom pricing is confirmed by email.</p>

        {configurationLines.length > 0 && (
          <div className="inquiry-summary">
            {configurationLines.map(([key, value]) => <span key={key}><small>{key}</small><strong>{String(value)}</strong></span>)}
          </div>
        )}

        <form onSubmit={submit} className="quick-form">
          <label>Your name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" autoFocus /></label>
          <div className="quick-form-row">
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Phone <span>(optional)</span><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+94…" /></label>
          </div>
          <div className="quick-form-row"><label>Budget <span>(optional)</span><input value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="e.g. USD 3,000–4,000" /></label><label>Required by <span>(optional)</span><input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label></div>
          <label>Anything else? <span>(optional)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Occasion, deadline, colour preference, budget or anything the studio should know…" rows={4} /></label>
          {!reference ? (
            <button className="button button-dark" type="submit" disabled={sending}><Mail size={18} /> {sending ? 'Sending…' : 'Send enquiry to studio'}</button>
          ) : (
            <div className="inquiry-success-actions">
              <button className="button button-dark" type="button" onClick={openWhatsApp}><MessageCircle size={18} /> Continue on WhatsApp</button>
              <button className="button button-ghost" type="button" onClick={onClose}>Done</button>
            </div>
          )}
          <small className={status && /please|could not/i.test(status) ? 'form-error' : ''}>{status || 'Your enquiry is stored in the private Admin inbox before any email is sent.'}</small>
          {reference && <small className="inquiry-reference">Reference {reference}</small>}
        </form>
      </section>
    </div>
  );
}

