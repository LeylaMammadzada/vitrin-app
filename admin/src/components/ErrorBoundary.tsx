import { Component, type ReactNode } from 'react';

/** Hər hansı ekranda gözlənilməz xəta olsa, boş səhifə əvəzinə səbəbi və "Yenilə" düyməsini göstərir. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="login">
        <div className="login-card">
          <h1>Xəta baş verdi</h1>
          <p className="muted small">Panel bu ekranı göstərə bilmədi. Səhifəni yeniləyin; təkrarlansa, bu mətni komandaya göndərin:</p>
          <pre className="small" style={{ whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
          <button className="link" onClick={() => location.reload()}>Səhifəni yenilə</button>
        </div>
      </div>
    );
  }
}
