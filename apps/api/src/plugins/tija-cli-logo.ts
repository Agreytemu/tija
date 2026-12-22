const TIJA_CLI_LOGO = `┌──────────────────────────────────────────────────────────┐
│           ░▒▓█  TIJA BUSINESS MANAGEMENT  █▓▒░           │
│                                                          │
│                █████  █████  █████   ███                 │
│                  █      █        █  █   █                │
│                  █      █        █  █████                │
│                  █      █    █   █  █   █                │
│                  █    █████   ███   █   █                │
│              BIASHARA YAKO. UDHIBITI WAKO.               │
└──────────────────────────────────────────────────────────┘`;

export interface PrintCliLogoOptions {
  trailingNewline?: boolean;
}

export function formatCliLogo(options: PrintCliLogoOptions = {}): string {
  return options.trailingNewline === false ? TIJA_CLI_LOGO : `${TIJA_CLI_LOGO}\n`;
}

export function printCliLogo(options: PrintCliLogoOptions = {}): void {
  process.stdout.write(formatCliLogo(options));
}

export default printCliLogo;
