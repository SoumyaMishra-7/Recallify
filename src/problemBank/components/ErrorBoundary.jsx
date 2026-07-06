import React from "react";
import { TriangleAlert } from "lucide-react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="glass rounded-2xl border-rose-400/30 p-8 text-center">
          <TriangleAlert className="mx-auto h-10 w-10 text-rose-300" />
          <h2 className="mt-4 text-xl font-bold text-white">Problem Bank could not render</h2>
          <p className="mt-2 text-sm text-slate-400">Refresh the page or try again after the current request finishes.</p>
          <button className="mt-5 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15" onClick={() => this.setState({ hasError: false })} type="button">
            Try Again
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
