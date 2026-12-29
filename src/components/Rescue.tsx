import { Component, type ReactNode } from 'react'

// Without this, one error would leave an empty black screen
export class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="rescue" role="alert">
        <h1>Something broke on this screen</h1>
        <p>Your logs are still saved on this device. Reopen the app to go on.</p>
        <button type="button" className="key" onClick={() => location.assign(location.pathname)}>
          Reopen Lin
        </button>
      </main>
    )
  }
}
