"use client";

import { Button } from "@battlewithbytes/ui";
import Image from "next/image";
import { withBasePath } from "@battlewithbytes/utils";

interface WelcomePlaceholderProps {
  onGetStarted: () => void;
}

export function WelcomePlaceholder({ onGetStarted }: WelcomePlaceholderProps) {
  return (
    <div className="welcome-placeholder">
      <div className="welcome-content">
        <div className="welcome-logo">
          <Image
            src={withBasePath("/battleforge.png")}
            alt="BattleForge Logo"
            width={120}
            height={120}
            priority
          />
        </div>
        <h2>Welcome to BattleForge</h2>
        <p>Browser-based embedded firmware development</p>
        <div className="welcome-steps">
          <div className="welcome-step">
            <span className="step-number">1</span>
            <span className="step-text">Select a target platform</span>
          </div>
          <div className="welcome-step">
            <span className="step-number">2</span>
            <span className="step-text">Write your C code</span>
          </div>
          <div className="welcome-step">
            <span className="step-number">3</span>
            <span className="step-text">Compile to ARM firmware</span>
          </div>
        </div>
        <Button variant="primary" size="lg" onClick={onGetStarted}>
          Get started
        </Button>
      </div>

      <style jsx>{`
        .welcome-placeholder {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--color-ground);
        }

        .welcome-content {
          text-align: center;
          max-width: 400px;
          padding: 40px;
        }

        .welcome-logo {
          display: flex;
          justify-content: center;
          align-items: center;
          margin-bottom: 24px;
        }

        .welcome-content h2 {
          margin: 0 0 8px 0;
          font-size: 1.8rem;
          font-weight: 600;
          color: var(--color-ink);
        }

        .welcome-content p {
          margin: 0 0 32px 0;
          font-size: 1rem;
          color: var(--color-ink-muted);
        }

        .welcome-steps {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 32px;
        }

        .welcome-step {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: var(--color-surface);
          border: 1px solid var(--color-line);
          border-radius: var(--radius-panel);
          text-align: left;
        }

        .step-number {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--color-surface-2);
          border: 1px solid var(--color-line-strong);
          color: var(--color-accent);
          font-family: var(--font-mono);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.9rem;
          font-weight: 600;
          flex-shrink: 0;
        }

        .step-text {
          color: var(--color-ink);
          font-size: 0.9rem;
        }
      `}</style>
    </div>
  );
}
