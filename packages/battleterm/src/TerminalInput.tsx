"use client";

/**
 * Terminal Input Component
 * A distinct, fixed input area at the bottom of the terminal
 * Handles command input, history, and auto-completion
 */

import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
  KeyboardEvent,
  ChangeEvent,
  forwardRef,
  useImperativeHandle,
} from "react";

export interface TerminalInputRef {
  focus: () => void;
  insertText: (text: string) => void;
}

export interface TerminalInputProps {
  isConnected: boolean;
  onCommand: (command: string) => void;
  placeholder?: string;
}

const TerminalInput = forwardRef<TerminalInputRef, TerminalInputProps>(({
  isConnected,
  onCommand,
  placeholder = "Type a command and press Enter...",
}, ref) => {
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  // Expose focus and insertText methods via ref
  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus();
    },
    insertText: (text: string) => {
      setInput((prev) => prev + text);
      inputRef.current?.focus();
    },
  }), []);

  // Auto-focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Auto-focus input when connected
  useEffect(() => {
    if (isConnected && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isConnected]);

  // Handle input change
  const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    setHistoryIndex(-1); // Reset history navigation when typing
  }, []);

  // Handle key down for command history and submission
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      // Arrow Up - previous command
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (
          commandHistory.length > 0 &&
          historyIndex < commandHistory.length - 1
        ) {
          const newIndex = historyIndex + 1;
          setHistoryIndex(newIndex);
          setInput(commandHistory[newIndex]);
        }
      }
      // Arrow Down - next command
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1;
          setHistoryIndex(newIndex);
          setInput(commandHistory[newIndex]);
        } else if (historyIndex === 0) {
          setHistoryIndex(-1);
          setInput("");
        }
      }
      // Enter - send command
      else if (e.key === "Enter") {
        e.preventDefault();
        const command = input.trim();

        if (command && isConnected) {
          // Add to history (most recent first)
          setCommandHistory((prev) => {
            const newHistory = [
              command,
              ...prev.filter((cmd) => cmd !== command),
            ];
            return newHistory.slice(0, 50); // Keep last 50 commands
          });

          // Send command
          onCommand(command);

          // Clear input
          setInput("");
          setHistoryIndex(-1);
        }
      }
    },
    [input, commandHistory, historyIndex, isConnected, onCommand],
  );

  // Focus input when connected
  const handleFocus = useCallback(() => {
    if (isConnected && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isConnected]);

  return (
    <div
      className="terminal-input-container flex items-center gap-2.5 border-t border-line bg-surface px-3 py-2.5 transition-colors duration-150 focus-within:border-accent/70"
      onClick={handleFocus}
    >
      {/* Prompt indicator */}
      <span
        aria-hidden="true"
        className="shrink-0 select-none font-mono text-sm font-bold text-accent"
      >
        &gt;
      </span>

      {/* Input field. No box of its own: the bar is the field, and its top
          edge lights up while the input has focus. */}
      <input
        ref={inputRef}
        type="text"
        data-ui="input"
        aria-label="Command to send"
        value={input}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        disabled={!isConnected}
        placeholder={
          isConnected ? placeholder : "Connect to a serial port to begin…"
        }
        className="min-w-0 flex-1 border-none bg-transparent font-mono text-sm text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-60"
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />
    </div>
  );
});

TerminalInput.displayName = "TerminalInput";

export default TerminalInput;
