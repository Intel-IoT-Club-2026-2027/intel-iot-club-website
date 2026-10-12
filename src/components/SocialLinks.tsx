import React from 'react';

export const SocialLinks: React.FC = () => {
  return (
    <div className="flex items-center space-x-4">
      {/* GitHub Link */}
      <a
        href="https://github.com/Intel-IoT-Club-2026-2027"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Intel IoT club on GitHub (opens in new tab)"
        className="text-muted hover:text-accent transition-colors duration-200 focus-visible:outline-accent"
      >
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
        </svg>
      </a>

      {/* LinkedIn Link (Replace with official club LinkedIn link if available) */}
      <a
        href="https://www.linkedin.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Intel IoT club on LinkedIn (opens in new tab)"
        className="text-muted hover:text-accent transition-colors duration-200 focus-visible:outline-accent"
      >
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      </a>

      {/* Email Link */}
      <a
        href="mailto:inteliotclub@amrita.edu"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Email Intel IoT club (opens in new tab)"
        className="text-muted hover:text-accent transition-colors duration-200 focus-visible:outline-accent"
      >
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M0 3v18h24v-18h-24zm6.623 7.929l-4.623 5.71v-10.33l4.613 4.62zm-.943-1.024l5.32 4.985 5.307-4.985 4.93 6.094h-20.564l5.007-6.094zm13.32-4.905l-8.004 7.51-8.005-7.51h16.009zm-14.377 11.929l4.89-6.042-4.89-4.89v10.932zm15.464-10.932l-4.89 4.89 4.89 6.042v-10.932z" />
        </svg>
      </a>
    </div>
  );
};