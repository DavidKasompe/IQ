import { Link } from 'react-router-dom';

const footerLinks = {
  Product: [
    { label: 'Dashboard', to: '/insights' },
    { label: 'Analysis', to: '/insights#analysis' },
    { label: 'Insights', to: '/insights' }
  ],
  Company: [
    { label: 'About', to: '/' },
    { label: 'Blog', to: '/' },
    { label: 'Contact', to: '#contact' }
  ],
  Legal: [
    { label: 'Privacy', to: '/' },
    { label: 'Terms', to: '/' },
    { label: 'Cookies', to: '/' }
  ]
};

const socialLinks = [
  { label: 'Twitter', href: 'https://twitter.com' },
  { label: 'LinkedIn', href: 'https://linkedin.com' },
  { label: 'GitHub', href: 'https://github.com' }
];

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-blue-100 bg-white px-6 py-14 text-slate-500 dark:bg-black dark:border-zinc-800 dark:text-zinc-400 transition-colors">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 md:flex-row md:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-slate-900 dark:text-white">
            <img src="/hec.png" alt="RaceIQ Logo" className="h-9 w-auto" />
            <div>
              <p className="text-lg font-semibold text-slate-900 dark:text-white">RaceIQ</p>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Advanced racing analytics platform</p>
            </div>
          </div>
        </div>
        <div className="grid flex-1 gap-8 text-sm md:grid-cols-3">
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category} className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{category}</h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link className="text-slate-500 transition hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400" to={link.to}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-col gap-4 border-t border-blue-100 pt-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between dark:border-zinc-800 dark:text-zinc-500">
        <p className="text-slate-500 dark:text-zinc-500">© {new Date().getFullYear()} RaceIQ. All rights reserved.</p>
        <div className="flex items-center gap-4">
          {socialLinks.map((social) => (
            <a key={social.label} href={social.href} className="transition hover:text-blue-600 dark:hover:text-blue-400" target="_blank" rel="noreferrer">
              {social.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
