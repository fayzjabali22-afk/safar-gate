'use client';

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCcw } from "lucide-react";
import { Button } from "./button";

interface Props {
  children?: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
}

/**
 * @component LocalErrorBoundary
 * @description THE SOVEREIGN SHIELD (SC-635-ISOLATION)
 * Prevents "White Screen of Death" by isolating component crashes.
 * Enforces "Graceful Degradation" protocol.
 */
export class LocalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Protocol 20: Secure logging of local ruptures
    console.error("[Sovereign Local Rupture]:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 border-2 border-dashed border-destructive/30 rounded-2xl bg-destructive/5 flex flex-col items-center justify-center text-center gap-3 animate-in fade-in duration-500">
          <div className="bg-destructive/10 p-2 rounded-full">
            <AlertCircle className="h-6 w-6 text-destructive" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-foreground">{this.props.fallbackTitle || 'تعثر هذا الجزء من القلعة'}</h3>
            <p className="text-[10px] text-muted-foreground">تمَّ عزل الانهيار موضعياً لحماية بقية النظام.</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 text-[10px] gap-2 font-bold"
            onClick={() => this.setState({ hasError: false })}
          >
            <RefreshCcw className="h-3 w-3" />
            إعادة المحاولة
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
