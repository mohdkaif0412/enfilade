"use client";
import { Component, type ReactNode } from "react";

/** If a 3D file fails to load, the page falls back to still images instead of breaking. */
export class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
