import { FormEvent, useState } from 'react';
import { Mail, MessageCircle, Send } from 'lucide-react';
import { useContent } from '../App';
import { api, whatsappUrl } from '../lib/api';

export default function Contact() {
  const { settings } = useContent();
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({ name: '', contact: '', message: '' });
  async function submit(event: FormEvent) {
    event.preventDefault(); setStatus('Saving…');
    try {
      await api('/api/inquiries', { method: 'POST', body: JSON.stringify({ type: 'contact', name: form.name, phone: form.contact, subject: 'Website contact', message: form.message }) });
      setStatus('Saved. Opening WhatsApp…');
      window.open(whatsappUrl(settings.whatsappNumber, `Hello LuckGem, I’m ${form.name}.\n${form.message}`), '_blank');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Please try again.'); }
  }
  return (
    <main className="contact-page">
      <section className="contact-panel"><div><span className="eyebrow">Private contact</span><h1>Tell us the useful part.</h1><p>No ten-step configurator. A name, contact method and one clear idea are enough to begin.</p><div className="contact-links"><a href={whatsappUrl(settings.whatsappNumber, 'Hello LuckGem, I would like to enquire.')} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp consultation</a><a href={`mailto:${settings.email}`}><Mail /> {settings.email}</a></div></div><form onSubmit={submit}><label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>WhatsApp or email<input required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></label><label>One useful detail<textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="A sapphire colour, ring idea, journey date, or inspiration…" /></label><button className="button button-dark" type="submit"><Send /> Continue</button><small>{status || 'Your message is saved locally and prepared for WhatsApp.'}</small></form></section>
    </main>
  );
}
