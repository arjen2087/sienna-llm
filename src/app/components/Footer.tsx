export default function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="section-padding mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 py-8 md:flex-row">
        <div className="flex items-center gap-3">
          <a href="/" className="font-serif text-base font-bold tracking-tight text-text-heading">
            Sienna
          </a>
          <span className="text-xs text-text-muted">by Massive LLC</span>
        </div>
        <p className="text-xs text-text-muted">
          &copy; {new Date().getFullYear()} Massive LLC. All rights reserved.
        </p>
        <nav className="flex items-center gap-4">
          <a href="mailto:hello@sienna.dev" className="text-xs text-text-muted transition-colors hover:text-terracotta">
            Contact
          </a>
          <a href="#" className="text-xs text-text-muted transition-colors hover:text-terracotta">
            Privacy
          </a>
          <a href="#" className="text-xs text-text-muted transition-colors hover:text-terracotta">
            Terms
          </a>
        </nav>
      </div>
    </footer>
  );
}
