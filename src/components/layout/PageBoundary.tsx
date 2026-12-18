import { Component, type ReactNode } from 'react'

export class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section role="alert" className="hd-panel hd-empty">
        <h1>ページを表示できませんでした</h1>
        <button className="hd-btn" onClick={() => window.location.reload()}>再読み込み</button>
      </section>
    )
  }
}
