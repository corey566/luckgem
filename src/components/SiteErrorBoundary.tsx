import { Component, type ErrorInfo, type ReactNode } from 'react';

const showDiagnostics = import.meta.env.DEV;

type Props = { children: ReactNode };
type State = { failed: boolean; message: string };

export default class SiteErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { failed: true, message: error?.message || 'Unknown render error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LuckGem render error', error, info);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="site-recovery">
          <div className="site-recovery-card">
            <img src="/assets/brand/luckgem-wordmark.webp" alt="LuckGem" />
            <span className="eyebrow">LuckGem</span>
            <h1>We couldn’t open this page.</h1>
            <p>Please refresh once. If the problem remains, the local development message below identifies the component that needs attention.</p>
            {showDiagnostics && this.state.message && <code className="site-recovery-debug">{this.state.message}</code>}
            <button className="button button-gold" onClick={() => window.location.reload()}>Refresh page</button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
