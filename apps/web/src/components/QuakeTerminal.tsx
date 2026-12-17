"use client";

import { useState, useEffect, useRef } from "react";
import { Button, isEditableTarget, Kbd } from "@battlewithbytes/ui";
import Console from "react-console-emulator";
import { loadCommands } from "@/components/interactive/terminal/CommandRegistry";

const registry = loadCommands();

// Map command instances to the format expected by react-console-emulator.
// Note: `execute` expects an array of strings.
const commands = Object.fromEntries(
  Object.entries(registry).map(([name, cmd]) => [
    name,
    {
      description: cmd.description,
      usage: cmd.usage,
      // Pass the arguments as an array and handle both sync and async results
      fn: async (...args: string[]) => {
        const result = cmd.execute(args);
        // Handle both synchronous and asynchronous results
        return result instanceof Promise ? await result : result;
      },
    },
  ]),
);

// Custom welcome component for the terminal
const TerminalWelcome = () => (
  <div className="terminal-welcome">
    <div className="ascii-art">BATTLE WITH BYTES</div>
    <p className="terminal-tagline">Ask me about little data.</p>
    <p className="terminal-help">
      Type &apos;help&apos; to see available commands
    </p>
  </div>
);

export default function QuakeTerminal() {
  const [open, setOpen] = useState(false);
  const consoleRef = useRef<InstanceType<typeof Console> | null>(null);

  // Handle closing the terminal
  const handleExit = () => {
    setOpen(false);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "~" || event.code === "Backquote") {
        // Leave the key alone under an open dialog (the tour, the image
        // viewer) and in any field other than the terminal's own prompt.
        const target = event.target as HTMLInputElement | null;
        const ownPrompt = target?.name === "react-console-emulator__input";
        if (document.querySelector("dialog[open]")) return;
        if (isEditableTarget(target) && !ownPrompt) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        setOpen((prev) => !prev);
        // Clear any stray tilde characters from the input after toggling.
        setTimeout(() => {
          const input = document.querySelector(
            'input[name="react-console-emulator__input"]',
          ) as HTMLInputElement | null;
          if (input) {
            input.value = input.value.replace(/~/g, "");
          }
        }, 0);
      }
    };

    document.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("quake-exit", handleExit as EventListener);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("quake-exit", handleExit as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      const terminalRoot = document.getElementById("quake-terminal-root");
      if (terminalRoot && !terminalRoot.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  useEffect(() => {
    const handleClear = () => {
      // Use the Console ref to clear the terminal history
      if (
        consoleRef.current &&
        typeof consoleRef.current.clearConsole === "function"
      ) {
        consoleRef.current.clearConsole();
      }
    };
    window.addEventListener("quake-clear", handleClear as EventListener);
    return () => {
      window.removeEventListener("quake-clear", handleClear as EventListener);
    };
  }, []);

  // Focus the terminal input when the terminal is opened.
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        const input = document.querySelector(
          'input[name="react-console-emulator__input"]',
        ) as HTMLInputElement | null;
        input?.focus();
      }, 0);
    }
  }, [open]);

  return (
    <div
      id="quake-terminal-root"
      className={`
        fixed top-0 left-0 w-full bg-black/95 text-accent z-50 
        shadow-[0_0_15px_rgba(0,255,157,0.3)] border-b border-accent/30
        transition-all duration-500 ease-in-out
        max-h-[40vh] overflow-hidden
        backdrop-blur-sm
        ${open ? "translate-y-0" : "-translate-y-full"}
      `}
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent/0 via-accent to-accent/0"></div>
      <div className="absolute top-1 right-4 flex space-x-2 p-2">
        <Button size="xs" onClick={handleExit}>
          Close <Kbd>~</Kbd>
        </Button>
      </div>

      {/* Add custom CSS for terminal styling */}
      <style jsx global>{`
        .terminal-welcome {
          padding: 1rem 0;
        }

        .ascii-art {
          color: #00ff9d;
          font-weight: bold;
          margin: 0 0 12px 0;
          font-size: 1.8rem;
          letter-spacing: 2px;
          font-family: var(--font-geist-mono), monospace;
          text-shadow: 0 0 5px rgba(0, 255, 157, 0.5);
        }

        .terminal-tagline {
          color: #ffffff;
          margin: 0 0 4px 0;
        }

        .terminal-help {
          color: #888888;
          margin: 0 0 12px 0;
        }

        .react-console-emulator {
          background: transparent !important;
        }

        .react-console-emulator__prompt {
          color: #00ff9d !important;
          font-weight: bold !important;
        }

        .react-console-emulator__input {
          caret-color: #00ff9d !important;
          color: white !important;
        }
      `}</style>

      <Console
        ref={consoleRef}
        autoFocus={true}
        commands={commands}
        welcomeMessage={<TerminalWelcome />}
        promptLabel="> "
        noDefaults={true}
        style={{
          minHeight: "250px",
          maxHeight: "40vh",
          overflow: "auto",
          padding: "2rem 1rem 1rem 1rem",
          fontFamily: "var(--font-geist-mono), monospace",
          fontSize: "0.9rem",
          lineHeight: "1.5",
          backgroundColor: "transparent",
        }}
        contentStyle={{
          padding: "1rem",
          color: "#ededed",
        }}
        inputStyle={{
          color: "#ededed",
          caretColor: "#00ff9d",
          fontFamily: "var(--font-geist-mono), monospace",
        }}
        messageStyle={{
          color: "#00ff9d",
          fontWeight: "bold",
        }}
      />
    </div>
  );
}
