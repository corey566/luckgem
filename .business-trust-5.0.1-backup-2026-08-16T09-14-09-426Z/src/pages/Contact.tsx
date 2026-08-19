import { FormEvent, useState } from 'react';
import { ArrowRight, Mail, MessageCircle, Search, Send } from 'lucide-react';
import { useContent } from '../App';
import { api, whatsappUrl } from '../lib/api';

export default function Contact() {
  const { settings } = useContent();
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({ name: '', contact: '', message: '' });
  async function submit(event: FormEvent) {
    event.preventDefault(); setStatus('Saving your message…');
    try {
      await api('/api/inquiries', { method: 'POST', body: JSON.stringify({ type: 'contact', name: form.name, email: form.contact.includes('@') ? form.contact : '', phone: form.contact.includes('@') ? '' : form.contact, subject: 'Website contact', message: form.message }) });
      setStatus('Saved. The studio can now reply from the Admin inbox.');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Please try again.'); }
  }
  return <main className="ref-page">
    <section className="ref-shell ref-page-hero" data-ref-reveal><div><span className="ref-kicker">CONTACT / PRIVATE STUDIO</span><h1>Tell us the part that matters.</h1></div><div className="ref-page-hero-side"><p>A colour you love, a ring you saved, an old stone you want to reset or a date you are working toward is enough for a first conversation.</p><button className="ref-pill-button dark" onClick={() => window.dispatchEvent(new Event('luckgem:open-finder'))}><Search /> Find jewellery for me</button></div></section>
    <section className="ref-shell ref-contact-grid" data-ref-reveal><div className="ref-contact-aside"><span className="ref-kicker light">DIRECT</span><h2>Start wherever you are.</h2><p>Messages are stored in the private Admin inbox before email delivery is attempted, so a mail configuration issue cannot lose the enquiry.</p><a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to enquire.')} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a><a href={`mailto:${settings.email}`}><Mail /> {settings.email}</a></div><form className="ref-contact-form" onSubmit={submit}><label><span>Your name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label><span>Email or phone</span><input required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></label><label><span>What should the studio know?</span><textarea required rows={7} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Stone, ring reference, occasion, deadline, budget or any useful detail…" /></label><button className="ref-pill-button dark" type="submit"><Send size={14} /> Send to studio</button><small>{status || 'Your message is saved before any email is sent.'}</small></form></section>
    <section className="ref-shell ref-spec-section"><div className="ref-spec-grid"><div><small>Response</small><strong>Private studio reply</strong></div><div><small>Email</small><strong>{settings.email}</strong></div><div><small>Location</small><strong>{settings.address}</strong></div><div><small>Appointments</small><strong>{settings.announcement || 'By appointment'}</strong></div></div></section>
  </main>;
}
