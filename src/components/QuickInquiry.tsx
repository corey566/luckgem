import { FormEvent, useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { api, whatsappUrl } from '../lib/api';
import { useContent } from '../App';

export default function QuickInquiry({ open, onClose, subject = 'Private consultation', itemId = '' }: { open: boolean; onClose: () => void; subject?: string; itemId?: string }) {
  const { settings } = useContent();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [open, onClose]);

  useEffect(() => { if (open) { setStatus(''); } }, [open]);
  if (!open) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setStatus('Please add your name.');
    setStatus('Preparing WhatsApp…');
    const message = `Hello LuckGem, I’m ${name.trim()}.\n\nEnquiry: ${subject}\n${note ? `Notes: ${note.trim()}\n` : ''}${contact ? `Preferred contact: ${contact.trim()}\n` : ''}${itemId ? `Reference: ${itemId}` : ''}`;
    try {
      await api('/api/inquiries', { method: 'POST', body: JSON.stringify({ type: 'whatsapp', name, phone: contact, subject, message: note, itemId }) });
    } catch {}
    window.open(whatsappUrl(settings.whatsappNumber, message), '_blank', 'noopener,noreferrer');
    setStatus('WhatsApp opened.');
    setTimeout(onClose, 700);
  }

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-title"><button className="icon-button modal-close" onClick={onClose} aria-label="Close inquiry"><X /></button><span className="eyebrow">One minute, no long checkout</span><h2 id="quick-title">Start the conversation.</h2><p>Give us one useful detail. We will prepare a WhatsApp message with the product or journey reference.</p><form onSubmit={submit} className="quick-form"><label>Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" autoFocus /></label><label>Phone or email <span>(optional)</span><input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="How should we reach you?" /></label><label>What should we know? <span>(optional)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Gemstone colour, occasion, date, ring style or travel plan…" rows={4} /></label><button className="button button-dark" type="submit"><MessageCircle size={18} /> Continue in WhatsApp</button><small className={status && status.includes('Please') ? 'form-error' : ''}>{status || 'No account. No checkout. No obligation to purchase.'}</small></form></section></div>;
}
