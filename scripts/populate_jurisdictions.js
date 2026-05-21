import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JURISDICTIONS_DIR = path.join(__dirname, '../heirtypes/jurisdictions');
const MAP_PATH = path.join(__dirname, '../server/data/country_legal_systems.json');

// Templates
const TEMPLATES = {
  civil: (id, name) => ({
    jurisdiction: id,
    displayName: name,
    legalSystem: "Civil Law",
    probateSystem: {
      court: "Civil Court / Family Court",
      jurisdiction: "Domicile of deceased",
      administration: "Universal Succession (Assets pass directly to heirs)",
      efficiency: "Generally efficient via Notary"
    },
    intestacyRules: {
      spouseAndChildren: {
        spouseShare: "Share varies (commonly 25-50%)",
        childrenShare: "Remainder (Equal shares)"
      },
      spouseOnly: "Inherits entire estate (unless parents survive)",
      childrenOnly: "100% (Equal shares)"
    },
    legitime: {
      description: "Forced Heirship (Legitime) applies",
      beneficiaries: ["Children", "Spouse", "Ascendants"],
      rule: "A portion of the estate is reserved for close family and cannot be willed away."
    },
    willRequirements: {
      types: {
        holographic: "Handwritten, signed, dated",
        notarial: "Public deed before a notary"
      }
    },
    taxation: {
      estateTax: "Check local laws",
      inheritanceTax: "Likely applies to beneficiaries based on relationship class"
    }
  }),
  common: (id, name) => ({
    jurisdiction: id,
    displayName: name,
    legalSystem: "Common Law",
    probateSystem: {
      court: "High Court / Probate Registry",
      jurisdiction: "Domicile of deceased",
      administration: "Executor/Administrator via Grant of Probate"
    },
    intestacyRules: {
      spouseAndChildren: {
        spouseShare: "Statutory Legacy + Life Interest or Share of Residue",
        childrenShare: "Remainder"
      },
      spouseOnly: "100% to Spouse"
    },
    legitime: {
      description: "Testamentary Freedom",
      rule: "Generally free to disinherit, subject to Family Provision claims for dependents."
    },
    willRequirements: {
      types: {
        formal: "Written, signed, 2 witnesses present at same time"
      }
    },
    taxation: {
      estateTax: "Check local laws (Estate Duty or Capital Gains on death)"
    }
  }),
  islamic: (id, name) => ({
    jurisdiction: id,
    displayName: name,
    legalSystem: "Islamic Law (Sharia)",
    probateSystem: {
      court: "Sharia Court / Personal Status Court",
      administration: "Determination of Heirs Deed"
    },
    intestacyRules: {
      rule: "Fixed Quranic Shares (Fara'id)",
      spouse: "Husband 1/2 or 1/4; Wife 1/4 or 1/8",
      children: "Son gets 2x share of Daughter"
    },
    legitime: {
      description: "Strict Forced Heirship",
      rule: "No bequest to heirs allowed. 2/3 of estate must follow Fara'id."
    },
    willRequirements: {
      limit: "Max 1/3 of estate (Wasiyyah) to non-heirs only."
    },
    taxation: {
      estateTax: "Generally None (Zakat may apply)"
    }
  })
};

const MD_TEMPLATES = {
  civil: (name) => `# ${name} Inheritance Laws

## Overview
${name} follows a **Civil Law** system. This typically means assets pass directly to heirs ("Universal Succession") without a complex probate administration phase.

## Legitime (Forced Heirship)
The most critical concept is **Legitime**. You **cannot** disinherit your children or spouse completely.
- A reserved portion (often 50% to 75%) is guaranteed to them.
- You can only freely will away the "Disposable Portion".

## Intestacy
If you die without a will:
- Spouse and Children inherit.
- If no children, Parents may inherit.

## Wills
- **Holographic**: Handwritten, dated, signed.
- **Notarial**: Public deed. Highly recommended for security.
`,
  common: (name) => `# ${name} Inheritance Laws

## Overview
${name} follows a **Common Law** system. The key principle is **Testamentary Freedom**.

## Freedom vs. Provision
- Generally, you can leave your assets to anyone.
- **Exception**: You must provide for your financial dependents (Spouse, minor children). If you fail to do so, they can challenge the Will in court for "reasonable provision".

## Intestacy
If you die without a will:
- The law sets a default distribution, usually prioritizing the Spouse and Children.

## Probate
Your Executor must obtain a **Grant of Probate** to validate the Will and access assets.
`,
  islamic: (name) => `# ${name} Inheritance Laws

## Overview
${name} applies **Islamic Law (Sharia)** to inheritance matters for Muslims.

## Fara'id (Fixed Shares)
The distribution is fixed by the Quran and cannot be altered by a Will.
- **Sons**: Receive 2x the share of Daughters.
- **Spouse**: Receives a fixed fraction (1/8 or 1/4 for wife; 1/4 or 1/2 for husband).
- **Parents**: Receive 1/6 each.

## The Will (Wasiyyah)
- You can only use a Will to bequeath up to **1/3** of your estate.
- This bequest can **only** go to non-heirs (e.g., charities, adopted children, friends). It cannot increase the share of a legal heir.
`
};

// --- MAIN ---

function run() {
  console.log("Loading Legal System Map...");
  let legalSystems;
  try {
    legalSystems = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));
  } catch (e) {
    console.error("Could not load map:", e);
    process.exit(1);
  }

  const dirs = fs.readdirSync(JURISDICTIONS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  console.log(`Found ${dirs.length} jurisdiction directories.`);

  dirs.forEach(dir => {
    const jsonPath = path.join(JURISDICTIONS_DIR, dir, `${dir}.json`);
    const mdPath = path.join(JURISDICTIONS_DIR, dir, `${dir}.md`);

    // Check JSON
    if (fs.existsSync(jsonPath)) {
      const content = fs.readFileSync(jsonPath, 'utf8');
      if (content.includes('"TBD"')) {
        console.log(`Populating TBD: ${dir}`);
        
        // Determine System
        let system = legalSystems[dir];
        if (!system) {
          // Try generic fallback
          if (['stan', 'arab', 'emirates', 'yemen', 'oman', 'qatar', 'bahrain', 'kuwait', 'iraq', 'syria', 'jordan', 'egypt', 'libya', 'tunisia', 'algeria', 'morocco', 'mauritania', 'sudan', 'somalia', 'djibouti', 'comoros', 'maldives'].some(s => dir.includes(s))) system = 'islamic';
          else if (['uk', 'kingdom', 'states', 'canada', 'australia', 'zealand', 'ireland', 'jamaica', 'bahamas', 'barbados', 'belize', 'guyana', 'trinidad', 'fiji', 'solomon', 'vanuatu', 'samoa', 'tonga', 'nigeria', 'ghana', 'kenya', 'uganda', 'zambia', 'malawi', 'botswana', 'lesotho', 'eswatini', 'namibia', 'zimbabwe', 'india', 'pakistan', 'bangladesh', 'sri-lanka', 'malaysia', 'singapore', 'brunei', 'cyprus', 'malta', 'israel'].some(s => dir.includes(s))) system = 'common'; // Heuristic guess for unmapped
          else system = 'civil'; // Default
        }

        // Generate JSON
        const displayName = dir.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        const templateFn = TEMPLATES[system] || TEMPLATES.civil;
        const newJson = templateFn(dir, displayName);
        fs.writeFileSync(jsonPath, JSON.stringify(newJson, null, 2));

        // Generate MD
        const mdTemplateFn = MD_TEMPLATES[system] || MD_TEMPLATES.civil;
        const newMd = mdTemplateFn(displayName);
        fs.writeFileSync(mdPath, newMd);
      }
    }
  });

  console.log("Population complete.");
}

run();
