import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, Plus, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { useContent } from '../App';
import SmartImage from './SmartImage';
import AuroraVideoMark from './AuroraVideoMark';

type Match = { type: string; id: string; title: string; url: string; image?: string; meta?: string };
type AuroraAction = { label: string; type: 'link' | 'finder' | 'inquiry'; url?: string };
type Message = { role: 'user' | 'aurora'; text: string; matches?: Match[]; actions?: AuroraAction[]; suggestions?: string[] };
type AuroraStatus = { provider: 'groq' | 'groq-tools' | 'local-fallback'; configured: boolean; model: string | null };
export type AuroraMemory = { occasion?: string; recipient?: string; jewelleryType?: string; gemstone?: string; colour?: string; style?: string; metal?: string; shape?: string; origin?: string; treatment?: string; budget?: string; timeline?: string; ringSize?: string; notes?: string };

type Props = { open: boolean; onClose: () => void };

const STORAGE_KEY = 'luckgem_aurora_conversation_v3';
const MEMORY_KEY = 'luckgem_aurora_memory_v1';

const starters = [
  'Help me find an engagement ring',
  'Help me choose a sapphire',
  'I want to customize a piece',
];

export default function AuroraAI({ open, onClose }: Props) {
  const { settings } = useContent();
  const location = useLocation();
  const defaultWelcome = settings.auroraWelcome || 'Tell me the occasion, a stone you love, a budget, or simply the feeling you want the piece to have.';
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved) && saved.some((item) => item?.role === 'user')) return saved.slice(-18);
    } catch { /* ignore */ }
    return [];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<AuroraStatus | null>(null);
  const [memory, setMemory] = useState<AuroraMemory>(() => {
    try { return JSON.parse(localStorage.getItem(MEMORY_KEY) || '{}') || {}; } catch { return {}; }
  });
  const end = useRef<HTMLDivElement | null>(null);
  const composer = useRef<HTMLTextAreaElement | null>(null);

  const contextLabel = useMemo(() => {
    if (location.pathname.startsWith('/designs/')) return 'This jewellery piece';
    if (location.pathname.startsWith('/designs')) return 'Jewellery';
    if (location.pathname.startsWith('/gemstones/')) return 'This gemstone';
    if (location.pathname.startsWith('/gemstones')) return 'Gemstones';
    if (location.pathname.startsWith('/learn')) return 'Gemstone guidance';
    return 'LuckGem';
  }, [location.pathname]);

  const hasConversation = messages.some((message) => message.role === 'user');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-18)));
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
    } catch { /* ignore */ }
    if (open) setTimeout(() => end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 20);
  }, [open, messages, memory]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => composer.current?.focus(), 120);
    if (status) return;
    api<AuroraStatus>('/api/aurora/status')
      .then(setStatus)
      .catch(() => setStatus({ provider: 'local-fallback', configured: false, model: null }));
  }, [open, status]);

  async function send(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const message = (suggested || input).trim();
    if (!message || loading) return;

    const nextMessages: Message[] = [...messages, { role: 'user' as const, text: message }].slice(-12);
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const visibleText = typeof document !== 'undefined'
        ? (document.querySelector('main')?.textContent || document.body?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 2200)
        : '';
      const result = await api<{ answer: string; matches?: Match[]; actions?: AuroraAction[]; suggestions?: string[]; memory?: AuroraMemory }>('/api/aurora', {
        method: 'POST',
        body: JSON.stringify({
          message,
          context: { path: location.pathname, search: location.search, title: typeof document !== 'undefined' ? document.title : '', visibleText },
          history: nextMessages.slice(-12).map(({ role, text }) => ({ role, text })),
          memory,
        }),
      });
      if (result.memory) setMemory(result.memory);
      const reply: Message = {
        role: 'aurora',
        text: result.answer,
        matches: (result.matches || []).slice(0, 4),
        actions: (result.actions || []).slice(0, 1),
        suggestions: (result.suggestions || []).slice(0, 2),
      };
      setMessages((current) => [...current, reply].slice(-18));
    } catch {
      const reply: Message = {
        role: 'aurora',
        text: 'I could not reach the LuckGem catalogue just now. I can still open the Jewellery Finder or pass your brief to the studio.',
        actions: [{ label: 'Open Jewellery Finder', type: 'finder' }],
      };
      setMessages((current) => [...current, reply].slice(-18));
    } finally {
      setLoading(false);
      setTimeout(() => composer.current?.focus(), 40);
    }
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  function handleAction(action: AuroraAction) {
    if (action.type === 'finder') window.dispatchEvent(new CustomEvent('luckgem:open-finder', { detail: { memory } }));
    if (action.type === 'inquiry') window.dispatchEvent(new CustomEvent('luckgem:open-inquiry', { detail: { memory } }));
    onClose();
  }

  function reset() {
    setMessages([]);
    setMemory({});
    setInput('');
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(MEMORY_KEY);
    } catch { /* ignore */ }
    setTimeout(() => composer.current?.focus(), 30);
  }

  if (!open) return null;

  return (
    <div className="ref-tool-overlay ref-aurora-overlay" role="dialog" aria-modal="true" aria-label={settings.auroraName || 'Aurora AI'}>
      <button className="ref-tool-backdrop" onClick={onClose} aria-label="Close Aurora AI" />

      <section className={`ref-aurora-panel ref-aurora-glass${hasConversation ? ' has-conversation' : ''}`}>
        <header className="ref-aurora-head ref-aurora-glass-head">
          <div className="ref-aurora-identity">
            <AuroraVideoMark size="sm" />
            <div>
              <strong>{settings.auroraName || 'Aurora'}</strong>
              <small>{contextLabel} <span>Â·</span> {status?.configured ? 'Groq' : 'LuckGem'}</small>
            </div>
          </div>
          <div className="ref-aurora-head-actions">
            <button onClick={reset} aria-label="New chat" title="New chat"><Plus /></button>
            <button className="ref-aurora-close" onClick={onClose} aria-label="Close Aurora AI" title="Close"><X /></button>
          </div>
        </header>

        {!hasConversation && (
          <div className="ref-aurora-empty">
            <AuroraVideoMark size="lg" />
            <p className="ref-aurora-eyebrow">YOUR LUCKGEM COMPANION</p>
            <h2>What can I help you find?</h2>
            <p>{defaultWelcome}</p>
            <div className="ref-aurora-starters">
              {starters.map((starter) => (
                <button key={starter} onClick={() => send(undefined, starter)}>{starter}<ArrowRight /></button>
              ))}
            </div>
          </div>
        )}

        <div className={`ref-aurora-messages${hasConversation ? ' active' : ''}`}>
          {messages.map((message, index) => {
            const isLastAurora = message.role === 'aurora' && index === messages.length - 1;
            return (
              <article className={message.role} key={`${message.role}-${index}`}>
                {message.role === 'aurora' && <AuroraVideoMark size="xs" className="ref-aurora-message-mark" />}
                <div className="ref-aurora-message-body">
                  <p>{message.text}</p>

                  {message.matches?.length ? (
                    <div className="ref-aurora-matches">
                      {message.matches.map((match) => (
                        <Link key={`${match.type}-${match.id}`} to={match.url} onClick={onClose}>
                          {match.image && <SmartImage src={match.image} alt={match.title} fallbackLabel="Image unavailable" />}
                          <span><small>{match.type}</small><strong>{match.title}</strong><em>{match.meta}</em></span>
                          <ArrowRight />
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {message.actions?.length ? (
                    <div className="ref-aurora-actions">
                      {message.actions.map((action) => action.type === 'link' && action.url
                        ? <Link key={action.label} to={action.url} onClick={onClose}>{action.label}<ArrowRight /></Link>
                        : <button key={action.label} onClick={() => handleAction(action)}>{action.label}<ArrowRight /></button>)}
                    </div>
                  ) : null}

                  {isLastAurora && message.suggestions?.length ? (
                    <div className="ref-aurora-followups">
                      {message.suggestions.map((suggestion) => <button key={suggestion} onClick={() => send(undefined, suggestion)}>{suggestion}</button>)}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}

          {loading && (
            <article className="aurora ref-aurora-thinking">
              <AuroraVideoMark size="xs" className="ref-aurora-message-mark" />
              <div className="ref-aurora-message-body">
                <p><span>Aurora is looking through LuckGem</span><b aria-hidden="true">â€¦</b></p>
              </div>
            </article>
          )}
          <div ref={end} />
        </div>

        <div className="ref-aurora-composer-shell ref-aurora-glass-composer">
          <form className="ref-aurora-form" onSubmit={(event) => send(event)}>
            <textarea
              ref={composer}
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onComposerKeyDown}
              placeholder="Ask Aurora about jewellery, gemstones or your ideaâ€¦"
              aria-label="Ask Aurora"
            />
            <button disabled={loading || !input.trim()} aria-label="Send"><ArrowUp /></button>
          </form>
          <small className="ref-aurora-note">Grounded in LuckGem's published catalogue. The studio confirms final availability and price.</small>
        </div>
      </section>
    </div>
  );
}

