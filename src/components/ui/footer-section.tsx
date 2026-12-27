import * as React from 'react';
import { Send, Sun, Moon, Mail, Globe, Code2, Share2, MessageSquare } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { Label } from './label';
import { Switch } from './switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip';
import { SheetCraftLogo } from './Logo';
import { SUPPORT_EMAIL } from './LegalSupportModal';

interface FooterdemoProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigateSection: (id: string) => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onSignIn: () => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function Footerdemo({
  isDarkMode,
  onToggleDarkMode,
  onNavigateSection,
  onOpenSupport,
  onOpenPrivacy,
  onSignIn,
  onToast,
}: FooterdemoProps) {
  const [email, setEmail] = React.useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      onToast('error', 'Enter a valid email', 'Please provide your email address to subscribe.');
      return;
    }
    setEmail('');
    onToast('success', 'Subscribed', 'We will notify you when new SheetCraft templates ship.');
  };

  return (
    <footer className="relative border-t border-[var(--sc-border)] bg-[var(--sc-bg)] text-[var(--sc-text)] transition-colors duration-300">
      <div className="max-w-[1200px] mx-auto px-5 py-12 sm:py-16 sm:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Newsletter */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <SheetCraftLogo size={24} className="text-[var(--sc-text)]" />
                <h2 className="sc-type-body font-bold text-[var(--sc-text)]">Stay Connected</h2>
              </div>
              <p className="sc-type-caption text-[var(--sc-text-muted)]">
                Get notified when new Excel templates, formula helpers, and SheetCraft updates launch.
              </p>
            </div>
            <form onSubmit={handleSubscribe} className="relative">
              <Input
                id="footer-newsletter-email"
                type="email"
                aria-label="Email address for SheetCraft updates"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="pr-12 rounded-full h-10"
              />
              <Button
                type="submit"
                size="icon"
                className="absolute right-1 top-1 h-8 w-8 rounded-full"
              >
                <Send className="h-4 w-4" />
                <span className="sr-only">Subscribe</span>
              </Button>
            </form>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-4">
            <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Quick Links</h3>
            <nav className="flex flex-col gap-2 sc-type-caption text-[var(--sc-text-muted)]">
              {[
                { id: 'home', label: 'Home' },
                { id: 'features', label: 'Features' },
                { id: 'about', label: 'Tablet Preview' },
                { id: 'docs', label: 'Templates' },
                { id: 'pricing', label: 'Pricing' },
                { id: 'faq', label: 'FAQ' },
              ].map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigateSection(link.id)}
                  className="text-left transition-colors hover:text-[#C65D38] cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Contact */}
          <div className="flex flex-col gap-4">
            <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Contact</h3>
            <address className="flex flex-col gap-2 sc-type-caption not-italic text-[var(--sc-text-muted)]">
              <p>SheetCraft SaaS Platform</p>
              <p>Website developed by MANNU</p>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(SUPPORT_EMAIL).catch(() => {});
                  onToast('success', 'Email copied', SUPPORT_EMAIL);
                }}
                className="inline-flex items-center gap-2 text-[var(--sc-text)] hover:text-[#C65D38] cursor-pointer"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span className="break-all">{SUPPORT_EMAIL}</span>
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="mt-2 text-left font-semibold text-[#C65D38] hover:underline cursor-pointer"
              >
                Open workspace login
              </button>
            </address>
          </div>

          {/* Controls & Theme Switch */}
          <div className="flex flex-col gap-4">
            <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Explore & Controls</h3>
            <TooltipProvider>
              <div className="flex gap-2">
                {[
                  { icon: Globe, label: 'Website Home', action: () => onNavigateSection('home') },
                  { icon: Code2, label: 'Built by MANNU', action: onOpenSupport },
                  {
                    icon: Share2,
                    label: 'Copy App URL',
                    action: () => {
                      navigator.clipboard.writeText(window.location.href).catch(() => {});
                      onToast('success', 'Link copied', 'Share SheetCraft with your team.');
                    },
                  },
                  { icon: MessageSquare, label: 'Contact Support', action: onOpenSupport },
                ].map(({ icon: Icon, label, action }) => (
                  <Tooltip key={label}>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={action}
                        className="rounded-full w-10 h-10"
                      >
                        <Icon className="h-4 w-4" />
                        <span className="sr-only">{label}</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{label}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>

            <div className="flex flex-col gap-4 pt-2">
              <div className="flex items-center gap-2">
                <Sun className="h-4 w-4 text-[var(--sc-text-muted)]" />
                <Switch
                  id="footer-dark-mode"
                  checked={isDarkMode}
                  onCheckedChange={onToggleDarkMode}
                />
                <Moon className="h-4 w-4 text-[var(--sc-text-muted)]" />
                <Label htmlFor="footer-dark-mode" className="sc-type-caption text-[var(--sc-text-muted)] cursor-pointer">
                  Dark mode
                </Label>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--sc-border)] pt-8 text-center md:flex-row">
          <p className="sc-type-caption text-[var(--sc-text-muted)]">
            © 2026 SheetCraft. All rights reserved. Website developed by MANNU.
          </p>
          <nav className="flex gap-6 sc-type-caption text-[var(--sc-text-muted)]">
            <button type="button" onClick={onOpenPrivacy} className="hover:text-[#C65D38] cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={onOpenSupport} className="hover:text-[#C65D38] cursor-pointer">
              Support
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
