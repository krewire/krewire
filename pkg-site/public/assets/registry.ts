interface RegistryPackage {
  lang: string;
  name: string;
  version: string;
  repo_url: string;
  import_path?: string;
  description?: string;
}

interface RegistryIndex {
  domain: string;
  packages: RegistryPackage[];
}

interface LangMeta {
  key: string;
  label: string;
  hint: string;
}

const LANG_ORDER: LangMeta[] = [
  { key: "go", label: "Go Modules", hint: "go get pkg.krewire.com/go/<package>" },
  { key: "npm", label: "TypeScript / npm", hint: "@krewire:registry=https://pkg.krewire.com/npm/" },
  { key: "rs", label: "Rust Crates", hint: "sparse+https://pkg.krewire.com/rs/index/" },
  { key: "php", label: "PHP Composer", hint: "https://pkg.krewire.com/php/packages.json" },
  { key: "py", label: "Python Packages", hint: "https://pkg.krewire.com/py/simple/" },
];

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function installCmd(pkg: RegistryPackage): string {
  if (pkg.lang === "go") {
    return "go get " + (pkg.import_path || pkg.name) + "@" + pkg.version;
  }
  if (pkg.lang === "npm") return "npm install " + pkg.name;
  if (pkg.lang === "rs") return "cargo add " + pkg.name;
  if (pkg.lang === "php") return "composer require " + pkg.name;
  if (pkg.lang === "py") return "pip install " + pkg.name;
  return "krew add " + pkg.name;
}

function renderSections(packages: RegistryPackage[], activeLang: string): void {
  const container = document.getElementById("registry-sections");
  if (!container) return;

  const grouped: Record<string, RegistryPackage[]> = {};
  for (const pkg of packages) {
    const k = pkg.lang.toLowerCase();
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(pkg);
  }

  let html = "";
  for (const meta of LANG_ORDER) {
    const list = grouped[meta.key] || [];
    if (list.length === 0) continue;
    if (activeLang && activeLang !== meta.key) continue;

    html += '<section class="grid gap-4">';
    html += '<div class="flex items-center justify-between gap-4 flex-wrap border-b pb-3">';
    html += '<div class="flex items-center gap-3">';
    html += '<h2 class="text-2xl font-bold">' + esc(meta.label) + "</h2>";
    html += '<span class="badge badge-primary badge-md" data-kiw-component="Badge"><span class="badge-text">' + list.length + "</span></span>";
    html += "</div>";
    html += '<code class="text-xs text-muted">' + esc(meta.hint) + "</code>";
    html += "</div>";
    html += '<div class="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">';
    for (const pkg of list) {
      const srcLink = pkg.repo_url
        ? '<a href="' + esc(pkg.repo_url) + '" target="_blank" rel="noopener" class="text-xs font-semibold hover:underline">Source ↗</a>'
        : "";
      html += '<article class="card p-5 grid gap-3" data-kiw-component="Card">';
      html += '<div class="flex items-center justify-between gap-2">';
      html += '<span class="badge badge-neutral badge-sm" data-kiw-component="Badge"><span class="badge-text">' + esc(pkg.version) + "</span></span>";
      html += srcLink + "</div>";
      html += '<h3 class="font-bold text-base break-all">' + esc(pkg.name) + "</h3>";
      html += '<p class="text-sm text-muted">' + esc(pkg.description || "") + "</p>";
      html += '<div class="terminal" data-kiw-component="Terminal"><div class="terminal-body flex items-center gap-2 px-3 py-2 overflow-x-auto min-w-0">';
      html += '<span class="terminal-prompt font-mono font-bold text-sm shrink-0">$</span>';
      html += '<code class="terminal-code font-mono text-xs font-bold whitespace-nowrap overflow-x-auto flex-1 min-w-0">' + esc(installCmd(pkg)) + "</code>";
      html += "</div></div></article>";
    }
    html += "</div></section>";
  }
  container.innerHTML = html || '<p class="text-muted">No packages found.</p>';
}

async function initRegistry(): Promise<void> {
  try {
    const res = await fetch("/v1/index.json");
    const data = (await res.json()) as RegistryIndex;
    const packages = data.packages || [];
    let activeLang = "";
    renderSections(packages, activeLang);

    const buttons = document.querySelectorAll("#registry-filters button[data-lang]");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLang = btn.getAttribute("data-lang") || "";
        buttons.forEach((b) => {
          const isCurrent = (b.getAttribute("data-lang") || "") === activeLang;
          b.classList.toggle("btn-primary", isCurrent);
          b.classList.toggle("btn-outline", !isCurrent);
        });
        renderSections(packages, activeLang);
      });
    });
  } catch {
    const container = document.getElementById("registry-sections");
    if (container) {
      container.innerHTML = '<p class="text-muted">Failed to load package index.</p>';
    }
  }
}

initRegistry();
