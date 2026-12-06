import { Component } from 'react';

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected render error on this page.',
    };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rk-card rk-edge-crimson p-4 text-center my-3 mx-auto" style={{ maxWidth: 520 }}>
          <h5 className="rk-heading rk-text-alarm mb-2">Page Load Issue</h5>
          <p className="small rk-muted mb-3">{this.state.errorMessage}</p>
          <div className="d-flex justify-content-center gap-2">
            <button
              type="button"
              className="btn btn-sm rk-btn-brand px-3"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onGoHome?.();
              }}
            >
              Go to Dashboard
            </button>
            <button
              type="button"
              className="btn btn-sm rk-btn-hud-outline px-3"
              onClick={() => window.location.reload()}
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
