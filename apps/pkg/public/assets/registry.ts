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

    html += '<section class="grid gap-4 min-w-0">';
    html += '<div class="flex items-center justify-between gap-4 flex-wrap border-b pb-3">';
    html += '<div class="flex items-center gap-3">';
    html += '<h2 class="text-2xl font-bold">' + esc(meta.label) + "</h2>";
    html += '<span class="badge badge-primary badge-md" data-kui-component="Badge"><span class="badge-text">' + list.length + "</span></span>";
    html += "</div>";
    html += '<code class="text-xs text-muted break-all">' + esc(meta.hint) + "</code>";
    html += "</div>";
    html += '<div class="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 min-w-0">';
    for (const pkg of list) {
      const srcLink = pkg.repo_url
        ? '<a href="' + esc(pkg.repo_url) + '" target="_blank" rel="noopener" class="text-xs font-semibold hover:underline shrink-0">Source ↗</a>'
        : "";
      html += '<article class="card p-5 grid gap-3 min-w-0 overflow-hidden" data-kui-component="Card">';
      html += '<div class="flex items-center justify-between gap-2 min-w-0">';
      html += '<span class="badge badge-neutral badge-sm" data-kui-component="Badge"><span class="badge-text">' + esc(pkg.version) + "</span></span>";
      html += srcLink + "</div>";
      html += '<h3 class="font-bold text-base break-all">' + esc(pkg.name) + "</h3>";
      html += '<p class="text-sm text-muted">' + esc(pkg.description || "") + "</p>";
      html += '<div class="pkg-terminal-slot min-w-0 max-w-full" data-cmd="' + esc(installCmd(pkg)) + '"></div></article>';
    }
    html += "</div></section>";
  }
  container.innerHTML = html || '<p class="text-muted">No packages found.</p>';

  const tpl = document.getElementById("pkg-terminal-template") as HTMLTemplateElement | null;
  if (tpl && tpl.content) {
    const slots = container.querySelectorAll(".pkg-terminal-slot");
    slots.forEach((slot) => {
      const cmd = slot.getAttribute("data-cmd") || "";
      const frag = tpl.content.cloneNode(true) as DocumentFragment;
      const codeEl = frag.querySelector(".terminal-code");
      if (codeEl) codeEl.textContent = cmd;
      slot.replaceWith(frag);
    });
  }
}

async function initRegistry(): Promise<void> {
  try {
    const res = await fetch("/v1/index.json");
    const data = (await res.json()) as RegistryIndex;
    const packages = data.packages || [];
    let activeLang = "";
    renderSections(packages, activeLang);

    const filterItems = document.querySelectorAll("#registry-filters [data-lang]");
    filterItems.forEach((item) => {
      item.addEventListener("click", () => {
        activeLang = item.getAttribute("data-lang") || "";
        filterItems.forEach((el) => {
          const isCurrent = (el.getAttribute("data-lang") || "") === activeLang;
          const btn = el.querySelector("button") || el;
          btn.classList.toggle("btn-primary", isCurrent);
          btn.classList.toggle("btn-outline", !isCurrent);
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
