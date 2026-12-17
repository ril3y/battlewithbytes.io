"use client";

import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { IconButton } from "@battlewithbytes/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { name: "Home", path: "/" },
  { name: "Blog", path: "/blog" },
  { name: "Tools", path: "/tools" },
  { name: "Projects", path: "/projects" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

export default function Navigation() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  // Close mobile menu when a link is clicked or route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-40 transition-all duration-300 ${
        scrolled ? "bg-black/80 backdrop-blur-md shadow-lg" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-accent font-mono font-bold text-xl">
              <span className="text-ink">&lt;</span>
              Battle<span className="text-ink">With</span>Bytes
              <span className="text-ink">/&gt;</span>
            </Link>
          </div>
          {/* Desktop Menu */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-6">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    href={item.path}
                    className={`nav-link${isActive ? " nav-link--active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <IconButton
              variant="ghost"
              label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-controls="mobile-menu"
              aria-expanded={isMobileMenuOpen}
              onClick={toggleMobileMenu}
            >
              {isMobileMenuOpen ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </IconButton>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden bg-black/90 backdrop-blur-md"
          id="mobile-menu"
        >
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  data-ui="link"
                  className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    isActive
                      ? "bg-accent text-on-accent"
                      : "text-ink-muted hover:bg-surface-3 hover:text-ink"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setIsMobileMenuOpen(false)} // Close menu on click
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <style jsx>{`
        .nav-link {
          position: relative;
          color: #e9faf6;
          font-family: "Fira Mono", monospace;
          font-size: 1.08rem;
          font-weight: 500;
          letter-spacing: 0.02em;
          padding: 0.38rem 1.1rem 0.38rem 1.1rem;
          border-radius: 1.3em;
          background: transparent;
          transition:
            background 0.18s cubic-bezier(0.4, 0, 0.2, 1),
            color 0.18s cubic-bezier(0.4, 0, 0.2, 1),
            box-shadow 0.18s cubic-bezier(0.4, 0, 0.2, 1);
          outline: none;
          box-shadow: none;
        }
        .nav-link:hover,
        .nav-link:focus {
          background: rgba(71, 230, 193, 0.13);
          color: #47e6c1;
          box-shadow: 0 2px 12px 0 rgba(71, 230, 193, 0.08);
        }
        .nav-link--active {
          background: #47e6c1;
          color: #181f1c;
          box-shadow: 0 2px 16px 0 rgba(71, 230, 193, 0.14);
        }
        .nav-link--active:focus {
          background: #47e6c1;
          color: #181f1c;
        }
      `}</style>
    </nav>
  );
}
