"use client";

/**
 * Terminal Display Component
 * xterm.js integration for terminal emulation
 */

import React, {
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
import type { Terminal } from "@xterm/xterm";
import type { FitAddon } from "@xterm/addon-fit";
import type { TerminalOptions } from "./serialTerminal.types";
import { getXtermOptions } from "./terminalUtils";
import {
  VERSION,
  formatChangelogForTerminal,
  getLatestChangelog,
} from "./version";
import "@xterm/xterm/css/xterm.css";

// Extended Terminal type with scroll interval
interface TerminalWithAnimation extends Terminal {
  __scrollInterval?: NodeJS.Timeout;
}

export interface TerminalDisplayRef {
  write: (data: string) => void;
  writeln: (data: string) => void;
  clear: () => void;
  getContent: () => string;
  getSelection: () => string;
  scrollToBottom: () => void;
  focus: () => void;
  stopAnimation: () => void;
}

interface TerminalDisplayProps {
  options: TerminalOptions;
  onData?: (data: string) => void;
  isConnected?: boolean;
}

const TerminalDisplay = forwardRef<TerminalDisplayRef, TerminalDisplayProps>(
  ({ options, onData }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const terminalRef = useRef<Terminal | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const contentBuffer = useRef<string>("");

    // Initialize terminal
    useEffect(() => {
      if (!containerRef.current) return;

      let mounted = true;

      // Dynamically import xterm modules (client-side only)
      const initTerminal = async () => {
        const { Terminal } = await import("@xterm/xterm");
        const { FitAddon } = await import("@xterm/addon-fit");
        const { WebLinksAddon } = await import("@xterm/addon-web-links");

        if (!mounted || !containerRef.current) return;

        // Create terminal instance
        const terminal = new Terminal(getXtermOptions(options));
        const fitAddon = new FitAddon();
        const webLinksAddon = new WebLinksAddon();

        terminal.loadAddon(fitAddon);
        terminal.loadAddon(webLinksAddon);

        terminal.open(containerRef.current);
        fitAddon.fit();

        // Block all keyboard input to terminal (it's display-only)
        // This prevents paste and typing from going directly to terminal
        terminal.attachCustomKeyEventHandler(() => {
          // Return false to prevent xterm.js from handling any key events
          // All input should go through the TerminalInput component
          return false;
        });

        // Handle user input (for raw data mode if needed)
        if (onData) {
          terminal.onData((data) => {
            onData(data);
          });
        }

        // Store refs
        terminalRef.current = terminal;
        fitAddonRef.current = fitAddon;

        // Scrolling animation for banner - no box, just clean text
        const bannerLines = [
          "",
          "   \x1b[1;32m███████╗  ██████╗  ████████╗ ████████╗ ██╗     ███████╗\x1b[0m",
          "   \x1b[1;32m██╔══██╗ ██╔══██╗ ╚══██╔══╝ ╚══██╔══╝ ██║     ██╔════╝\x1b[0m",
          "   \x1b[1;32m██████╦╝ ███████║    ██║       ██║    ██║     █████╗\x1b[0m",
          "   \x1b[1;32m██╔══██╗ ██╔══██║    ██║       ██║    ██║     ██╔══╝\x1b[0m",
          "   \x1b[1;32m███████║ ██║  ██║    ██║       ██║    ███████╗███████╗\x1b[0m",
          "   \x1b[1;32m╚══════╝ ╚═╝  ╚═╝    ╚═╝       ╚═╝    ╚══════╝╚══════╝\x1b[0m",
          "",
          "              \x1b[1;35m████████╗ ███████╗ ██████╗  ███╗   ███╗\x1b[0m",
          "              \x1b[1;35m╚══██╔══╝ ██╔════╝ ██╔══██╗ ████╗ ████║\x1b[0m",
          "                 \x1b[1;35m██║    █████╗   ██████╔╝ ██╔████╔██║\x1b[0m",
          "                 \x1b[1;35m██║    ██╔══╝   ██╔══██╗ ██║╚██╔╝██║\x1b[0m",
          "                 \x1b[1;35m██║    ███████╗ ██║  ██║ ██║ ╚═╝ ██║\x1b[0m",
          "                 \x1b[1;35m╚═╝    ╚══════╝ ╚═╝  ╚═╝ ╚═╝     ╚═╝\x1b[0m",
          "",
          "                    \x1b[1;33mBrowser-Based Serial Terminal\x1b[0m",
          `                         \x1b[0;37mBattleTerm ${VERSION}\x1b[0m`,
          "                    \x1b[0;36mhttps://battlewithbytes.io\x1b[0m",
          "",
          "\x1b[1;36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m",
          "",
        ];

        // Get changelog for display
        const changelog = getLatestChangelog();
        const changelogLines = formatChangelogForTerminal(changelog, 5);

        // Typewriter text with delays and varied colors (faster animation)
        const typewriterText = [
          { text: "\x1b[1;33m  Getting Started:\x1b[0m", delay: 150 },
          {
            text: "\x1b[0;36m  • Click the \x1b[1;32mConnect\x1b[0;36m button above to select your serial port\x1b[0m",
            delay: 30,
          },
          {
            text: "\x1b[0;36m  • Configure baud rate and settings via the \x1b[1;35m⚙\x1b[0;36m icon\x1b[0m",
            delay: 30,
          },
          {
            text: "\x1b[0;36m  • Use \x1b[1;33m↑/↓\x1b[0;36m arrows for command history\x1b[0m",
            delay: 30,
          },
          { text: "", delay: 20 },
          ...changelogLines.map((line, idx) => ({
            text: line,
            delay: idx === 0 ? 100 : 30,
          })),
          { text: "", delay: 20 },
          { text: "\x1b[1;32m  Quick Features:\x1b[0m", delay: 80 },
          {
            text: "\x1b[0;35m  ◆ \x1b[0;37mANSI colors\x1b[0;90m  ◆ \x1b[0;37mHex view\x1b[0;90m  ◆ \x1b[0;37mCommand history\x1b[0;90m  ◆ \x1b[0;37mCopy/paste\x1b[0m",
            delay: 30,
          },
          {
            text: "\x1b[0;35m  ◆ \x1b[0;37mDownload logs\x1b[0;90m  ◆ \x1b[0;37mTimestamps\x1b[0;90m  ◆ \x1b[0;37mTX/RX indicators\x1b[0m",
            delay: 30,
          },
          { text: "", delay: 20 },
          {
            text: "\x1b[2;32m  ► Ready. Click \x1b[1;32mConnect\x1b[2;32m to begin...\x1b[0m",
            delay: 30,
          },
        ];

        let bannerIndex = 0;

        // Scroll in banner (fast)
        const scrollInterval = setInterval(() => {
          if (bannerIndex < bannerLines.length) {
            terminal.writeln(bannerLines[bannerIndex]);
            bannerIndex++;
          } else {
            // Banner complete, start typewriter
            clearInterval(scrollInterval);

            // Typewriter effect - write line by line with delays
            let typewriterIndex = 0;
            const writeNextLine = () => {
              if (typewriterIndex < typewriterText.length) {
                const current = typewriterText[typewriterIndex];
                terminal.writeln(current.text);
                typewriterIndex++;

                // Schedule next line with delay
                const timeout = setTimeout(writeNextLine, current.delay);
                (terminal as TerminalWithAnimation).__scrollInterval = timeout;
              }
            };

            // Start typewriter with minimal delay
            const initialTimeout = setTimeout(writeNextLine, 100);
            (terminal as TerminalWithAnimation).__scrollInterval =
              initialTimeout;
          }
        }, 25);

        // Refit whenever the terminal's box changes size. The window resizing
        // is one cause; the bars above and below changing height is another
        // (connecting adds controls, an error adds a row, a narrow window
        // wraps them), and that happens with no window resize at all.
        let fitFrame = 0;
        const scheduleFit = () => {
          cancelAnimationFrame(fitFrame);
          fitFrame = requestAnimationFrame(() => fitAddonRef.current?.fit());
        };
        const resizeObserver =
          typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver(scheduleFit);
        if (containerRef.current) resizeObserver?.observe(containerRef.current);
        window.addEventListener("resize", scheduleFit);

        // Store cleanup function
        return () => {
          window.removeEventListener("resize", scheduleFit);
          resizeObserver?.disconnect();
          cancelAnimationFrame(fitFrame);
          clearInterval(scrollInterval);
          const terminalWithAnim = terminal as TerminalWithAnimation;
          if (terminalWithAnim.__scrollInterval) {
            clearTimeout(terminalWithAnim.__scrollInterval);
          }
          terminal.dispose();
        };
      };

      let cleanup: (() => void) | undefined;
      initTerminal().then((fn) => {
        cleanup = fn;
      });

      // Cleanup
      return () => {
        mounted = false;
        if (cleanup) cleanup();
        terminalRef.current = null;
        fitAddonRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Update terminal options when they change
    // Note: Some options like cols/rows can only be set in constructor
    useEffect(() => {
      if (!terminalRef.current) return;

      const terminal = terminalRef.current;

      // Only update options that can be changed after construction
      // Note: cursorBlink is always false - this is a display-only terminal
      terminal.options.cursorStyle = options.cursorStyle;
      terminal.options.fontFamily = options.fontFamily;
      terminal.options.fontSize = options.fontSize;
      terminal.options.scrollback = options.scrollback;

      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    }, [options]);

    // Expose methods via ref
    useImperativeHandle(
      ref,
      () => ({
        write: (data: string) => {
          if (terminalRef.current) {
            terminalRef.current.write(data);
            contentBuffer.current += data;
          }
        },
        writeln: (data: string) => {
          if (terminalRef.current) {
            terminalRef.current.writeln(data);
            contentBuffer.current += data + "\n";
          }
        },
        clear: () => {
          if (terminalRef.current) {
            terminalRef.current.clear();
            contentBuffer.current = "";
          }
        },
        getContent: () => {
          return contentBuffer.current;
        },
        getSelection: () => {
          if (terminalRef.current) {
            return terminalRef.current.getSelection();
          }
          return "";
        },
        scrollToBottom: () => {
          if (terminalRef.current) {
            terminalRef.current.scrollToBottom();
          }
        },
        focus: () => {
          if (terminalRef.current) {
            terminalRef.current.focus();
          }
        },
        stopAnimation: () => {
          if (terminalRef.current) {
            const terminal = terminalRef.current as TerminalWithAnimation;
            if (terminal.__scrollInterval) {
              clearTimeout(terminal.__scrollInterval);
              terminal.__scrollInterval = undefined;
            }
            terminalRef.current.clear();
            contentBuffer.current = "";
          }
        },
      }),
      [],
    );

    return (
      <div
        ref={containerRef}
        className="terminal-container h-full w-full rounded bg-black overflow-hidden"
        style={{ padding: "8px", maxHeight: "100%" }}
      />
    );
  },
);

TerminalDisplay.displayName = "TerminalDisplay";

export default TerminalDisplay;
