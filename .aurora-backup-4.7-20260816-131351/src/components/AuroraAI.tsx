import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Gem, MessageCircle, Search, Sparkles, WandSparkles, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { useContent } from '../App';
import SmartImage from './SmartImage';

type Match = { type: string; id: string; title: string; url: string; image?: string; meta?: string };
type AuroraAction = { label: string; type: 'link' | 'finder' | 'inquiry'; url?: string };
type Message = { role: 'user' | 'aurora'; text: string; matches?: Match[]; actions?: AuroraAction[]; suggestions?: string[] };
type AuroraStatus = { provider: 'groq' | 'local-fallback'; configured: boolean; model: string | null };

type Props = { open: boolean; onClose: () => void };

const STORAGE_KEY = 'luckgem_aurora_conversation_v2';

export default function AuroraAI({ open, onClose }: Props) {
  const { settings } = useContent();
  const location = useLocation();

  const defaultWelcome =
    settings.auroraWelcome ||
    'Tell me what you are shopping for. I can narrow the catalogue, explain stones and help you prepare a custom enquiry.';

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved) && saved.length) return saved.slice(-18);
    } catch {
      /* ignore */
    }

    return [{
      role: 'aurora',
      text: defaultWelcome,
      suggestions: [
        'Find an engagement ring',
        'Help me choose a sapphire',
        'I have a budget',
        'How does customization work?',
      ],
    }];
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<AuroraStatus | null>(null);
  const end = useRef<HTMLDivElement | null>(null);

  const contextLabel = useMemo(() => {
    if (location.pathname.startsWith('/designs/')) return 'Viewing a jewellery piece';
    if (location.pathname.startsWith('/designs')) return 'Browsing jewellery';
    if (location.pathname.startsWith('/gemstones/')) return 'Viewing a gemstone';
    if (location.pathname.startsWith('/gemstones')) return 'Browsing gemstones';
    if (location.pathname.startsWith('/learn')) return 'Reading gemstone guidance';
    return 'LuckGem companion';
  }, [location.pathname]);

  const hasConversation = messages.some((message) => message.role === 'user');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-18)));
    } catch {
      /* ignore */
    }

    if (open) {
      setTimeout(() => end.current?.scrollIntoView({ block: 'end' }), 20);
    }
  }, [open, messages]);

  useEffect(() => {
    if (!open || status) return;

    api<AuroraStatus>('/api/aurora/status')
      .then(setStatus)
      .catch(() =>
        setStatus({
          provider: 'local-fallback',
          configured: false,
          model: null,
        }),
      );
  }, [open, status]);

  async function send(event?: FormEvent, suggested?: string) {
    event?.preventDefault();

    const message = (suggested || input).trim();
    if (!message || loading) return;

    const nextMessages: Message[] = [
      ...messages,
      { role: 'user' as const, text: message },
    ].slice(-12);

    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const result = await api<{
        answer: string;
        matches?: Match[];
        actions?: AuroraAction[];
        suggestions?: string[];
      }>('/api/aurora', {
        method: 'POST',
        body: JSON.stringify({
          message,
          context: {
            path: location.pathname,
            search: location.search,
          },
          history: nextMessages
            .slice(-6)
            .map(({ role, text }) => ({ role, text })),
        }),
      });

      const auroraMessage: Message = {
        role: 'aurora',
        text: result.answer,
        matches: result.matches || [],
        actions: result.actions || [],
        suggestions: result.suggestions || [],
      };

      setMessages((current) =>
        [...current, auroraMessage].slice(-18),
      );
    } catch {
      const fallbackMessage: Message = {
        role: 'aurora',
        text: "I could not reach LuckGem's catalogue service just now. You can still use the Jewellery Finder or send the studio a private enquiry.",
        actions: [
          { label: 'Open Jewellery Finder', type: 'finder' },
          { label: 'Enquire', type: 'inquiry' },
        ],
      };

      setMessages((current) =>
        [...current, fallbackMessage].slice(-18),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleAction(action: AuroraAction) {
    if (action.type === 'finder') {
      window.dispatchEvent(new CustomEvent('luckgem:open-finder'));
    }

    if (action.type === 'inquiry') {
      window.dispatchEvent(new CustomEvent('luckgem:open-inquiry'));
    }

    onClose();
  }

  function reset() {
    const fresh: Message[] = [{
      role: 'aurora',
      text: defaultWelcome,
      suggestions: [
        'Find an engagement ring',
        'Help me choose a sapphire',
        'I have a budget',
        'How does customization work?',
      ],
    }];

    setMessages(fresh);

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  if (!open) return null;

  return (
    <div
      className="ref-tool-overlay ref-aurora-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={settings.auroraName || 'Aurora AI'}
    >
      <button
        className="ref-tool-backdrop"
        onClick={onClose}
        aria-label="Close Aurora AI"
      />

      <section
        className={`ref-aurora-panel${hasConversation ? ' has-conversation' : ''}`}
      >
        <div
          className="ref-aurora-grabber"
          aria-hidden="true"
        />

        <header className="ref-tool-head ref-aurora-head">
          <div className="ref-aurora-title">
            <span>
              <Sparkles />
              LUCKGEM COMPANION
            </span>

            <h2>{settings.auroraName || 'Aurora AI'}</h2>

            <small>
              <i />
              {contextLabel}
              {status
                ? ` · ${status.configured ? 'Groq' : 'Local'}`
                : ''}
            </small>
          </div>

          <div className="ref-aurora-head-actions">
            <button onClick={reset}>New chat</button>

            <button
              className="ref-aurora-close"
              onClick={onClose}
              aria-label="Close Aurora AI"
            >
              <X />
            </button>
          </div>
        </header>

        <div
          className="ref-aurora-intents"
          aria-label="Aurora shortcuts"
        >
          <button
            onClick={() =>
              send(undefined, 'Help me find jewellery for an occasion')
            }
          >
            <Search />
            <span>
              Find a piece
              <small>Occasion, style & budget</small>
            </span>
          </button>

          <button
            onClick={() =>
              send(undefined, 'Help me choose a gemstone')
            }
          >
            <Gem />
            <span>
              Choose a stone
              <small>Colour, origin & treatment</small>
            </span>
          </button>

          <button
            onClick={() =>
              send(undefined, 'How can I customize a jewellery piece?')
            }
          >
            <WandSparkles />
            <span>
              Customize
              <small>Stone, metal & setting</small>
            </span>
          </button>

          <button
            onClick={() =>
              send(undefined, 'I want to speak to the studio')
            }
          >
            <MessageCircle />
            <span>
              Studio help
              <small>Quote or consultation</small>
            </span>
          </button>
        </div>

        <div className="ref-aurora-messages">
          {messages.map((message, index) => (
            <article
              className={message.role}
              key={`${message.role}-${index}`}
            >
              <div className="ref-aurora-avatar">
                {message.role === 'aurora'
                  ? <Sparkles />
                  : 'YOU'}
              </div>

              <div className="ref-aurora-message-body">
                <p>{message.text}</p>

                {message.matches?.length ? (
                  <div className="ref-aurora-matches">
                    {message.matches.map((match) => (
                      <Link
                        key={`${match.type}-${match.id}`}
                        to={match.url}
                        onClick={onClose}
                      >
                        {match.image && (
                          <SmartImage
                            src={match.image}
                            alt={match.title}
                            fallbackLabel="Reference image unavailable"
                          />
                        )}

                        <span>
                          <small>{match.type}</small>
                          <strong>{match.title}</strong>
                          <em>{match.meta}</em>
                        </span>

                        <ArrowRight />
                      </Link>
                    ))}
                  </div>
                ) : null}

                {message.actions?.length ? (
                  <div className="ref-aurora-actions">
                    {message.actions.map((action) =>
                      action.type === 'link' && action.url ? (
                        <Link
                          key={action.label}
                          to={action.url}
                          onClick={onClose}
                        >
                          {action.label}
                          <ArrowRight />
                        </Link>
                      ) : (
                        <button
                          key={action.label}
                          onClick={() => handleAction(action)}
                        >
                          {action.label}
                          <ArrowRight />
                        </button>
                      ),
                    )}
                  </div>
                ) : null}

                {message.suggestions?.length ? (
                  <div className="ref-aurora-followups">
                    {message.suggestions
                      .slice(0, 4)
                      .map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() =>
                            send(undefined, suggestion)
                          }
                        >
                          {suggestion}
                        </button>
                      ))}
                  </div>
                ) : null}
              </div>
            </article>
          ))}

          {loading && (
            <article className="aurora">
              <div className="ref-aurora-avatar">
                <Sparkles />
              </div>

              <div className="ref-aurora-message-body">
                <p>
                  Looking through LuckGem jewellery,
                  gemstones and guidance…
                </p>
              </div>
            </article>
          )}

          <div ref={end} />
        </div>

        <div className="ref-aurora-composer-shell">
          <form
            className="ref-aurora-form"
            onSubmit={(event) => send(event)}
          >
            <input
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              placeholder="Ask about a piece, stone, budget…"
              aria-label="Ask Aurora"
            />

            <button
              disabled={loading || !input.trim()}
              aria-label="Send"
            >
              <ArrowRight />
            </button>
          </form>

          <small className="ref-aurora-note">
            <Sparkles />
            AI guidance from LuckGem's published catalogue.
            Studio confirms final availability and price.
          </small>
        </div>
      </section>
    </div>
  );
}

