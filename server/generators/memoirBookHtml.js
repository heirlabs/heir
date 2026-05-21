/**
 * Memoir Book HTML Generator
 *
 * Converts a MemoirBookSession into a complete HTML document
 * suitable for puppeteer PDF rendering, matching the 63-page
 * "My Life, My Legacy" template layout.
 *
 * Produces two outputs:
 *   - Interior PDF (all content pages)
 *   - Cover PDF (back + spine + front as a single spread)
 */

const THEMES = {
  gold: { primary: '#cfb53b', secondary: '#f5e6b8', accent: '#b29345', text: '#2c2c2c', textLight: '#5a5a5a' },
  navy: { primary: '#1b3a5c', secondary: '#c8d8e8', accent: '#2a5580', text: '#1a1a1a', textLight: '#4a5568' },
  forest: { primary: '#2d5a3d', secondary: '#c8ddd0', accent: '#3d7a52', text: '#1a1a1a', textLight: '#4a5548' },
  burgundy: { primary: '#722f37', secondary: '#e8c8cc', accent: '#8b3a44', text: '#1a1a1a', textLight: '#5a4548' },
  slate: { primary: '#4a5568', secondary: '#cbd5e0', accent: '#5a6578', text: '#1a1a1a', textLight: '#4a5568' }
};

export class MemoirBookHtmlGenerator {
  constructor(sessionData) {
    this.data = sessionData;
    this.theme = THEMES[sessionData?.coverDesign?.colorTheme] || THEMES.gold;
    this.pages = [];
    this.tocEntries = []; // Tracks { title, pageIndex } for dynamic TOC
  }

  // ── PUBLIC METHODS ───────────────────────────────────────────────

  generateFullBook() {
    this.pages = [];

    if (this.data.bookMode === 'blank_workbook') {
      this.addBlankWorkbookPages();
      this.addBackPage();
      const frontMatter = [];
      frontMatter.push(this.generateDedicationHtml());
      frontMatter.push(this.generateTableOfContentsHtml());
      return this.wrapInDocument([...frontMatter, ...this.pages].join('\n'));
    }

    const skipped = new Set(this.data.skippedSteps || []);
    const storyStatus = (cat) => this.data.stories?.[cat]?.status;
    const isBlankPrint = (cat) => storyStatus(cat) === 'blank_print';
    const isSkippedOmit = (cat) => storyStatus(cat) === 'skipped';

    // Part 1: About Me
    this.addPartDivider(1, 'About Me');
    this.addPersonalInfoPage();
    this.addTimelinePage();

    // Part 2: My Stories
    this.addPartDivider(2, 'My Stories');
    const storyCategories = [
      'childhood', 'education', 'career', 'love', 'family',
      'friendships', 'travels', 'challenges', 'joys', 'wisdom', 'favorites'
    ];
    const storyTitles = {
      childhood: 'Childhood & Early Years',
      education: 'Education & Coming of Age',
      career: 'Career & Calling',
      love: 'Love & Relationships',
      family: 'Family & Parenthood',
      friendships: 'Friendships & Community',
      travels: 'Travels & Adventures',
      challenges: 'Challenges & Resilience',
      joys: 'Joys & Proudest Moments',
      wisdom: 'Wisdom & Life Lessons',
      favorites: 'Favorite Things'
    };

    for (const cat of storyCategories) {
      const story = this.data.stories?.[cat];
      if (cat === 'love' && this.data.hasPartner === false) continue;
      if (cat === 'family' && this.data.hasChildren === false) continue;
      if (isSkippedOmit(cat)) continue;
      if (isBlankPrint(cat)) {
        this.pages.push(this.renderSkippedSectionPage(storyTitles[cat], 'Reserved for you to fill in by hand.'));
        continue;
      }
      if (story?.primaryText || story?.photos?.length > 0) {
        this.addStoryPages(cat, storyTitles[cat], story);
      }
    }

    // Part 3: Letters
    this.addPartDivider(3, 'Letters to My Loved Ones');
    const letterRecipients = [
      { key: 'spouse', title: 'Letter to My Spouse / Partner', salutation: 'My dearest,' },
      { key: 'children', title: 'Letter to My Children', salutation: 'To my beloved children,' },
      { key: 'grandchildren', title: 'Letter to My Grandchildren', salutation: 'To my grandchildren,' },
      { key: 'friends', title: 'Letter to My Friends', salutation: 'To the friends who shaped my life,' },
      { key: 'world', title: 'A Letter to the World', salutation: 'To anyone who reads these words,' }
    ];

    for (const { key, title, salutation } of letterRecipients) {
      const letter = this.data.letters?.[key];
      if (key === 'spouse' && this.data.hasPartner === false) continue;
      if (key === 'children' && this.data.hasChildren === false) continue;
      if (key === 'grandchildren' && this.data.hasGrandchildren === false) continue;
      if (letter?.status === 'skipped') continue;
      if (letter?.status === 'blank_print') {
        this.pages.push(`<div class="book-page letter-page">
          <h2 class="section-title">${this.escapeHtml(title)}</h2>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <p class="letter-salutation">${this.escapeHtml(salutation)}</p>
          <div class="blank-lines">${this.renderBlankLines(22)}</div>
        </div>`);
        continue;
      }
      if (letter?.text) {
        this.addLetterPage(title, salutation, letter.text);
      }
    }

    // Mark unused 'skipped' set for completeness
    void skipped;

    // Part 4: Final Wishes (conditional)
    if (this.data.finalWishesIncluded && this.data.finalWishes) {
      this.addPartDivider(4, 'My Final Wishes');
      this.addFinalWishesPages();
    }

    // Part 5: Estate (conditional)
    const estateBlankSections = (this.data.estate?.blankPrintSections) || [];
    const shouldRenderEstate = (this.data.estateIncluded && this.data.estate)
      || estateBlankSections.length > 0;
    if (shouldRenderEstate) {
      this.addPartDivider(5, 'Estate & Legal Affairs');
      this.addEstatePages();
    }

    // Part 6: Reflections
    if (this.data.reflections?.ethicalWill || this.data.reflections?.thingsToKnow || this.data.reflections?.finalWords) {
      this.addPartDivider(6, 'Reflections & Closing');
      this.addReflectionsPages();
    }

    // Back page
    this.addBackPage();

    // Wrap with dedication and TOC at the front
    const frontMatter = [];
    frontMatter.push(this.generateDedicationHtml());
    frontMatter.push(this.generateTableOfContentsHtml());

    const allPages = [...frontMatter, ...this.pages];
    return this.wrapInDocument(allPages.join('\n'));
  }

  generatePreview() {
    // Generate a watermarked 5-page preview
    this.pages = [];
    this.addPartDivider(1, 'About Me');
    this.addPersonalInfoPage();
    this.addTimelinePage();

    const frontMatter = [this.generateDedicationHtml()];
    const previewPages = [...frontMatter, ...this.pages.slice(0, 4)];

    // Add watermark overlay to each page
    const watermarked = previewPages.map(page =>
      page.replace('class="book-page"', 'class="book-page preview-page"')
    );

    const watermarkCss = `
      .preview-page::after {
        content: 'PREVIEW';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-35deg);
        font-size: 80px;
        font-weight: bold;
        color: rgba(200, 200, 200, 0.15);
        pointer-events: none;
        z-index: 10;
      }
    `;

    return this.wrapInDocument(watermarked.join('\n'), watermarkCss);
  }

  generateCover(pageCount) {
    const spineWidth = (pageCount / 444) + 0.06; // inches
    const totalWidth = 8.5 + spineWidth + 8.5 + 0.25; // back + spine + front + bleed
    const totalHeight = 11 + 0.25;
    const design = this.data.coverDesign || {};
    const info = this.data.personalInfo || {};

    return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;0,700;1,400&display=swap');
  @page { size: ${totalWidth}in ${totalHeight}in; margin: 0; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Crimson Text', Georgia, serif; }
  .cover-spread {
    width: ${totalWidth}in;
    height: ${totalHeight}in;
    position: relative;
    background: linear-gradient(135deg, ${this.theme.primary}, ${this.theme.secondary});
    display: flex;
  }
  .back-cover {
    width: ${8.5 + 0.125}in;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    padding: 1in 1in 1.5in;
    text-align: center;
  }
  .spine {
    width: ${spineWidth}in;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${this.theme.primary};
  }
  .spine-text {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-size: ${spineWidth > 0.3 ? '10pt' : '7pt'};
    color: ${this.theme.text === '#2c2c2c' ? '#fff' : this.theme.text};
    letter-spacing: 0.05em;
    opacity: 0.8;
  }
  .front-cover {
    width: ${8.5 + 0.125}in;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 1.5in 1in;
    text-align: center;
    position: relative;
    overflow: hidden;
  }
  .cover-photo-bg {
    position: absolute;
    top: 0; left: 0; width: 100%; height: 100%;
    object-fit: ${info.coverPhotoFitMode || 'cover'};
    object-position: ${Math.round(((info.coverPhotoFocalX ?? 0.5) * 100))}% ${Math.round(((info.coverPhotoFocalY ?? 0.5) * 100))}%;
    opacity: ${design.layoutMode === 'photo_full' ? '0.85' : design.layoutMode === 'photo_top' ? '0.55' : '0.1'};
  }
  .cover-text-shield {
    position: relative;
    z-index: 2;
    ${design.layoutMode === 'photo_full' || design.layoutMode === 'photo_top'
      ? `background: rgba(255,255,255,0.55); padding: 24pt 18pt; border-radius: 8pt;`
      : ''}
  }
  .cover-subtitle {
    font-size: 10pt;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: ${this.theme.text};
    opacity: 0.65;
    margin-bottom: 12pt;
    position: relative;
  }
  .cover-title {
    font-size: 32pt;
    font-weight: 700;
    color: ${this.theme.text};
    line-height: 1.2;
    margin-bottom: 20pt;
    position: relative;
  }
  .cover-divider {
    display: flex;
    align-items: center;
    gap: 6pt;
    margin-bottom: 20pt;
    position: relative;
  }
  .cover-divider-line {
    width: 40pt;
    height: 1pt;
    background: ${this.theme.text};
    opacity: 0.3;
  }
  .cover-divider-diamond {
    width: 8pt;
    height: 8pt;
    background: ${this.theme.text};
    transform: rotate(45deg);
    opacity: 0.4;
  }
  .cover-author {
    font-size: 14pt;
    color: ${this.theme.text};
    opacity: 0.8;
    position: relative;
  }
  .back-tagline {
    font-size: 11pt;
    color: ${this.theme.text};
    opacity: 0.5;
    line-height: 1.6;
    max-width: 4in;
  }
  .back-logo {
    font-size: 10pt;
    color: ${this.theme.text};
    opacity: 0.3;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    margin-top: 0.5in;
  }
</style></head><body>
<div class="cover-spread">
  <div class="back-cover">
    <p class="back-tagline">Prepared with love and care. A memoir and legacy guide created with HEIR.</p>
    <p class="back-logo">HEIR.ES</p>
  </div>
  <div class="spine">
    <span class="spine-text">${this.escapeHtml((design.titleText || 'My Life, My Legacy').substring(0, 30))}</span>
  </div>
  <div class="front-cover">
    ${info.coverPhotoUrl ? `<img src="${this.sanitizeUrl(info.coverPhotoUrl)}" class="cover-photo-bg" />` : ''}
    <div class="cover-text-shield">
      <p class="cover-subtitle">${this.escapeHtml(design.subtitleText || 'A Memoir & Estate Preparation Guide')}</p>
      <h1 class="cover-title">${this.escapeHtml(design.titleText || 'My Life, My Legacy')}</h1>
      <div class="cover-divider">
        <div class="cover-divider-line"></div>
        <div class="cover-divider-diamond"></div>
        <div class="cover-divider-line"></div>
      </div>
      <p class="cover-author">${this.escapeHtml(design.authorDisplayName || info.fullName || '')}</p>
    </div>
  </div>
</div>
</body></html>`;
  }

  // ── PAGE BUILDERS ────────────────────────────────────────────────

  addPartDivider(partNumber, title) {
    // Record TOC entry: +2 accounts for dedication and TOC pages as front matter
    this.tocEntries.push({ title: `Part ${partNumber}: ${title}`, pageIndex: this.pages.length + 2 });
    this.pages.push(`
      <div class="book-page part-divider">
        <div class="part-divider-content">
          <div class="gold-line-h"></div>
          <p class="part-number">Part ${partNumber}</p>
          <h2 class="part-title">${this.escapeHtml(title)}</h2>
          <div class="gold-divider">
            <div class="gold-line"></div>
            <div class="gold-diamond"></div>
            <div class="gold-line"></div>
          </div>
        </div>
      </div>
    `);
  }

  addPersonalInfoPage() {
    const info = this.data.personalInfo || {};
    const fields = [
      { label: 'Full Name', value: info.fullName },
      { label: 'Date of Birth', value: info.dateOfBirth },
      { label: 'Birthplace', value: info.birthPlace },
      { label: 'Current City', value: info.currentCity }
    ].filter(f => f.value);

    this.pages.push(`
      <div class="book-page">
        <h2 class="section-title">About Me</h2>
        <div class="gold-divider">
          <div class="gold-line"></div>
          <div class="gold-diamond"></div>
          <div class="gold-line"></div>
        </div>
        <div class="info-grid">
          ${fields.map(f => `
            <div class="info-field">
              <p class="info-label">${this.escapeHtml(f.label)}</p>
              <p class="info-value">${this.escapeHtml(f.value)}</p>
            </div>
          `).join('')}
        </div>
        ${info.coverPhotoUrl ? `
          <div class="profile-photo-container">
            <img src="${this.sanitizeUrl(info.coverPhotoUrl)}" class="profile-photo" />
          </div>
        ` : ''}
      </div>
    `);
  }

  addTimelinePage() {
    const timeline = this.data.personalInfo?.timeline || [];
    if (timeline.length === 0) return;

    const sorted = [...timeline].sort((a, b) => a.year - b.year);

    this.pages.push(`
      <div class="book-page">
        <h2 class="section-title">My Life Timeline</h2>
        <div class="gold-divider">
          <div class="gold-line"></div>
          <div class="gold-diamond"></div>
          <div class="gold-line"></div>
        </div>
        <div class="timeline">
          ${sorted.map(entry => `
            <div class="timeline-entry">
              <span class="timeline-year">${entry.year}</span>
              <div class="timeline-dot"></div>
              <span class="timeline-event">${this.escapeHtml(entry.event)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `);
  }

  addStoryPages(category, title, story) {
    const text = story?.primaryText || '';
    const photos = story?.photos || [];
    const secondary = story?.secondaryPrompts || [];

    // Calculate if we need multiple pages based on content length
    const contentChunks = this.splitTextForPages(text, 2000);

    contentChunks.forEach((chunk, i) => {
      this.pages.push(`
        <div class="book-page">
          ${i === 0 ? `
            <h2 class="section-title">${this.escapeHtml(title)}</h2>
            <div class="gold-divider">
              <div class="gold-line"></div>
              <div class="gold-diamond"></div>
              <div class="gold-line"></div>
            </div>
          ` : `
            <p class="continued-header">${this.escapeHtml(title)} (continued)</p>
          `}

          <div class="story-text">${this.formatParagraphs(chunk)}</div>

          ${i === 0 && photos.length > 0 ? `
            <div class="photo-grid">
              ${photos.slice(0, 2).map(p => `
                <div class="photo-frame">
                  <img src="${this.sanitizeUrl(p.url)}" class="story-photo" />
                  ${p.caption ? `<p class="photo-caption">${this.escapeHtml(p.caption)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${i === contentChunks.length - 1 && secondary.filter(s => s.answer).length > 0 ? `
            <div class="secondary-prompts">
              ${secondary.filter(s => s.answer).map(s => `
                <div class="secondary-prompt">
                  <p class="prompt-question">${this.escapeHtml(s.prompt)}</p>
                  <p class="prompt-answer">${this.escapeHtml(s.answer)}</p>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `);
    });
  }

  addLetterPage(title, salutation, text) {
    this.pages.push(`
      <div class="book-page letter-page">
        <h2 class="section-title">${this.escapeHtml(title)}</h2>
        <div class="gold-divider">
          <div class="gold-line"></div>
          <div class="gold-diamond"></div>
          <div class="gold-line"></div>
        </div>
        <p class="letter-salutation">${this.escapeHtml(salutation)}</p>
        <div class="letter-body">${this.formatParagraphs(text)}</div>
      </div>
    `);
  }

  addFinalWishesPages() {
    const w = this.data.finalWishes;
    const serviceLabels = {
      traditional_funeral: 'Traditional Funeral',
      celebration_of_life: 'Celebration of Life',
      religious_ceremony: 'Religious Ceremony',
      private_family: 'Private / Family Only',
      no_service: 'No Service',
      other: 'Other'
    };
    const burialLabels = {
      traditional_burial: 'Traditional Burial',
      cremation: 'Cremation',
      green_burial: 'Green / Natural Burial',
      donation_to_science: 'Donation to Science',
      other: 'Other'
    };

    let html = `
      <div class="book-page">
        <h2 class="section-title">My Final Wishes</h2>
        <div class="gold-divider">
          <div class="gold-line"></div>
          <div class="gold-diamond"></div>
          <div class="gold-line"></div>
        </div>
    `;

    if (w.serviceType) {
      html += `<div class="wishes-section">
        <h3 class="wishes-heading">Funeral & Memorial Preferences</h3>
        <p><strong>Type of Service:</strong> ${this.escapeHtml(serviceLabels[w.serviceType] || w.serviceType)}</p>
        ${w.serviceLocation ? `<p><strong>Location:</strong> ${this.escapeHtml(w.serviceLocation)}</p>` : ''}
        ${w.officiant ? `<p><strong>Officiant:</strong> ${this.escapeHtml(w.officiant)}</p>` : ''}
        ${w.speakers ? `<p><strong>Speakers:</strong> ${this.escapeHtml(w.speakers)}</p>` : ''}
      </div>`;
    }

    if (w.burialPreference) {
      html += `<div class="wishes-section">
        <h3 class="wishes-heading">Burial / Cremation</h3>
        <p><strong>Preference:</strong> ${this.escapeHtml(burialLabels[w.burialPreference] || w.burialPreference)}</p>
        ${w.cemeteryLocation ? `<p><strong>Location:</strong> ${this.escapeHtml(w.cemeteryLocation)}</p>` : ''}
        ${w.ashDisposition ? `<p><strong>Ash Disposition:</strong> ${this.escapeHtml(w.ashDisposition)}</p>` : ''}
        ${w.specialRequests ? `<p><strong>Special Requests:</strong> ${this.escapeHtml(w.specialRequests)}</p>` : ''}
      </div>`;
    }

    if (w.obituaryDraft) {
      html += `<div class="wishes-section">
        <h3 class="wishes-heading">Obituary Draft</h3>
        <div class="story-text">${this.formatParagraphs(w.obituaryDraft)}</div>
      </div>`;
    }

    if (w.music?.length > 0 || w.readings?.length > 0) {
      html += `<div class="wishes-section">
        <h3 class="wishes-heading">Music, Readings & Special Requests</h3>
        ${w.music?.length > 0 ? `<p><strong>Music:</strong> ${w.music.map(m => this.escapeHtml(m)).join(', ')}</p>` : ''}
        ${w.readings?.length > 0 ? `<p><strong>Readings:</strong> ${w.readings.map(r => this.escapeHtml(r)).join(', ')}</p>` : ''}
        ${w.flowersDonations ? `<p><strong>Flowers / Donations:</strong> ${this.escapeHtml(w.flowersDonations)}</p>` : ''}
      </div>`;
    }

    html += '</div>';
    this.pages.push(html);
  }

  addEstatePages() {
    const e = this.data.estate || {};
    const blankSections = new Set(e.blankPrintSections || []);

    // Page 1: Will, POA, Healthcare
    let page1 = `<div class="book-page"><h2 class="section-title">Estate & Legal Affairs</h2>
      <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>`;

    if (e.hasWill !== null) {
      page1 += `<div class="estate-section">
        <h3 class="wishes-heading">Will & Testament</h3>
        <p><strong>Has Will:</strong> ${e.hasWill ? 'Yes' : 'No'}</p>
        ${e.willDate ? `<p><strong>Date:</strong> ${this.escapeHtml(e.willDate)}</p>` : ''}
        ${e.willLocation ? `<p><strong>Location:</strong> ${this.escapeHtml(e.willLocation)}</p>` : ''}
        ${e.attorneyName ? `<p><strong>Attorney:</strong> ${this.escapeHtml(e.attorneyName)}</p>` : ''}
        ${e.executors ? `<p><strong>Executor(s):</strong> ${this.escapeHtml(e.executors)}</p>` : ''}
      </div>`;
    }

    if (e.financialPoaAgent || e.healthcarePoaAgent) {
      page1 += `<div class="estate-section">
        <h3 class="wishes-heading">Power of Attorney</h3>
        ${e.financialPoaAgent ? `<p><strong>Financial POA:</strong> ${this.escapeHtml(e.financialPoaAgent)}</p>` : ''}
        ${e.healthcarePoaAgent ? `<p><strong>Healthcare POA:</strong> ${this.escapeHtml(e.healthcarePoaAgent)}</p>` : ''}
      </div>`;
    }

    if (e.hasLivingWill !== null) {
      page1 += `<div class="estate-section">
        <h3 class="wishes-heading">Healthcare Directive</h3>
        <p><strong>Has Living Will:</strong> ${e.hasLivingWill ? 'Yes' : 'No'}</p>
        ${e.lifeSupportPreferences ? `<p>${this.escapeHtml(e.lifeSupportPreferences)}</p>` : ''}
        ${e.organDonationWishes ? `<p><strong>Organ Donation:</strong> ${this.escapeHtml(e.organDonationWishes)}</p>` : ''}
      </div>`;
    }

    page1 += '</div>';
    this.pages.push(page1);

    // Page 2: Financial details (if any exist)
    const hasFinancials = (e.insurancePolicies?.length > 0) ||
      (e.financialAccounts?.length > 0) ||
      (e.properties?.length > 0) ||
      (e.beneficiaries?.length > 0);

    if (hasFinancials) {
      let page2 = `<div class="book-page"><p class="continued-header">Estate & Legal Affairs (continued)</p>`;

      if (e.insurancePolicies?.length > 0) {
        page2 += `<div class="estate-section">
          <h3 class="wishes-heading">Insurance Policies</h3>
          <table class="estate-table">
            <tr><th>Type</th><th>Company</th><th>Policy #</th><th>Beneficiary</th></tr>
            ${e.insurancePolicies.map(p => `<tr>
              <td>${this.escapeHtml(p.type || '')}</td>
              <td>${this.escapeHtml(p.provider || '')}</td>
              <td>${this.escapeHtml(p.policyNumber || '')}</td>
              <td>${this.escapeHtml(p.beneficiary || '')}</td>
            </tr>`).join('')}
          </table>
        </div>`;
      }

      if (e.financialAccounts?.length > 0) {
        page2 += `<div class="estate-section">
          <h3 class="wishes-heading">Financial Accounts</h3>
          <table class="estate-table">
            <tr><th>Institution</th><th>Type</th><th>Last 4</th></tr>
            ${e.financialAccounts.map(a => `<tr>
              <td>${this.escapeHtml(a.institution || '')}</td>
              <td>${this.escapeHtml(a.type || '')}</td>
              <td>${this.escapeHtml(a.accountHint || '')}</td>
            </tr>`).join('')}
          </table>
        </div>`;
      }

      if (e.beneficiaries?.length > 0) {
        page2 += `<div class="estate-section">
          <h3 class="wishes-heading">Beneficiary Designations</h3>
          <table class="estate-table">
            <tr><th>Name</th><th>Relationship</th><th>Designation</th><th>%</th></tr>
            ${e.beneficiaries.map(b => `<tr>
              <td>${this.escapeHtml(b.name || '')}</td>
              <td>${this.escapeHtml(b.relationship || '')}</td>
              <td>${this.escapeHtml(b.designation || '')}</td>
              <td>${this.escapeHtml(b.percentage || '')}</td>
            </tr>`).join('')}
          </table>
        </div>`;
      }

      page2 += '</div>';
      this.pages.push(page2);
    }

    // Page 2.5: Crypto / Bank / Life Insurance — completed or blank
    this.addCryptoSection(e, blankSections);
    this.addBankSection(e, blankSections);
    this.addLifeInsuranceSection(e, blankSections);

    // Page 3: Contacts & Documents
    const hasContacts = (e.importantContacts?.length > 0) || (e.documentLocations?.length > 0);

    if (hasContacts || blankSections.has('document_locations')) {
      let page3 = `<div class="book-page"><p class="continued-header">Estate & Legal Affairs (continued)</p>`;

      if (e.importantContacts?.length > 0) {
        page3 += `<div class="estate-section">
          <h3 class="wishes-heading">Important Contacts</h3>
          <table class="estate-table">
            <tr><th>Role</th><th>Name</th><th>Phone</th><th>Email</th></tr>
            ${e.importantContacts.map(c => `<tr>
              <td>${this.escapeHtml(c.role || '')}</td>
              <td>${this.escapeHtml(c.name || '')}</td>
              <td>${this.escapeHtml(c.phone || '')}</td>
              <td>${this.escapeHtml(c.email || '')}</td>
            </tr>`).join('')}
          </table>
        </div>`;
      }

      if (e.documentLocations?.length > 0) {
        page3 += `<div class="estate-section">
          <h3 class="wishes-heading">Document Locator</h3>
          <table class="estate-table">
            <tr><th>Document</th><th>Location</th></tr>
            ${e.documentLocations.map(d => `<tr>
              <td>${this.escapeHtml(d.document || '')}</td>
              <td>${this.escapeHtml(d.location || '')}</td>
            </tr>`).join('')}
          </table>
        </div>`;
      } else if (blankSections.has('document_locations')) {
        page3 += this.renderBlankTable({
          heading: 'Document Locator (fill in by hand)',
          columns: ['Document', 'Location', 'Notes'],
          rows: 8
        });
      }

      page3 += '</div>';
      this.pages.push(page3);
    }
  }

  // ── BLANK-FILL ESTATE SECTIONS ─────────────────────────────────────

  renderBlankTable({ heading, columns, rows = 6, instructions }) {
    const headerCells = columns.map(c => `<th>${this.escapeHtml(c)}</th>`).join('');
    const blankRows = Array.from({ length: rows }, () => `
      <tr>${columns.map(() => '<td class="blank-fill-cell">&nbsp;</td>').join('')}</tr>
    `).join('');
    return `<div class="estate-section">
      <h3 class="wishes-heading">${this.escapeHtml(heading)}</h3>
      ${instructions ? `<p class="blank-fill-instructions">${this.escapeHtml(instructions)}</p>` : ''}
      <table class="estate-table blank-fill-table">
        <tr>${headerCells}</tr>
        ${blankRows}
      </table>
    </div>`;
  }

  addCryptoSection(estate, blankSections) {
    const crypto = estate.cryptoAccounts || [];
    if (crypto.length > 0) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        <div class="estate-section">
          <h3 class="wishes-heading">Cryptocurrency Accounts</h3>
          <p class="blank-fill-instructions">Never record seed phrases or private keys here. Use this page only for institution names, custodial accounts, and where written keys are stored.</p>
          <table class="estate-table">
            <tr><th>Platform / Wallet</th><th>Asset</th><th>Account / Wallet Hint</th><th>Key Storage Location</th></tr>
            ${crypto.map(c => `<tr>
              <td>${this.escapeHtml(c.platform || '')}</td>
              <td>${this.escapeHtml(c.asset || '')}</td>
              <td>${this.escapeHtml(c.accountHint || '')}</td>
              <td>${this.escapeHtml(c.keyStorageLocation || '')}</td>
            </tr>`).join('')}
          </table>
        </div>
      </div>`);
      return;
    }
    if (blankSections.has('crypto')) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        ${this.renderBlankTable({
          heading: 'Cryptocurrency Accounts (fill in by hand)',
          columns: ['Platform / Wallet', 'Asset', 'Account / Wallet Hint', 'Key Storage Location'],
          rows: 6,
          instructions: 'Never write seed phrases or private keys directly on this page. Record where they are kept.'
        })}
      </div>`);
    }
  }

  addBankSection(estate, blankSections) {
    const banks = estate.bankAccounts || [];
    if (banks.length > 0) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        <div class="estate-section">
          <h3 class="wishes-heading">Bank Accounts</h3>
          <table class="estate-table">
            <tr><th>Institution</th><th>Account Type</th><th>Last 4</th><th>Online Login Hint</th><th>Joint Owner</th></tr>
            ${banks.map(b => `<tr>
              <td>${this.escapeHtml(b.institution || '')}</td>
              <td>${this.escapeHtml(b.accountType || '')}</td>
              <td>${this.escapeHtml(b.accountHint || '')}</td>
              <td>${this.escapeHtml(b.onlineLoginHint || '')}</td>
              <td>${this.escapeHtml(b.jointOwner || '')}</td>
            </tr>`).join('')}
          </table>
        </div>
      </div>`);
      return;
    }
    if (blankSections.has('bank')) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        ${this.renderBlankTable({
          heading: 'Bank Accounts (fill in by hand)',
          columns: ['Institution', 'Account Type', 'Last 4', 'Online Login Hint', 'Joint Owner'],
          rows: 7,
          instructions: 'List bank or credit-union accounts. Do not write passwords here; record where passwords are stored.'
        })}
      </div>`);
    }
  }

  addLifeInsuranceSection(estate, blankSections) {
    const policies = estate.lifeInsurance || [];
    if (policies.length > 0) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        <div class="estate-section">
          <h3 class="wishes-heading">Life Insurance Policies</h3>
          <table class="estate-table">
            <tr><th>Insurer</th><th>Policy #</th><th>Face Amount</th><th>Beneficiary</th><th>Contact</th></tr>
            ${policies.map(p => `<tr>
              <td>${this.escapeHtml(p.insurer || '')}</td>
              <td>${this.escapeHtml(p.policyNumber || '')}</td>
              <td>${this.escapeHtml(p.faceAmount || '')}</td>
              <td>${this.escapeHtml(p.beneficiary || '')}</td>
              <td>${this.escapeHtml(p.agentContact || '')}</td>
            </tr>`).join('')}
          </table>
        </div>
      </div>`);
      return;
    }
    if (blankSections.has('life_insurance')) {
      this.pages.push(`<div class="book-page">
        <p class="continued-header">Estate & Legal Affairs (continued)</p>
        ${this.renderBlankTable({
          heading: 'Life Insurance Policies (fill in by hand)',
          columns: ['Insurer', 'Policy #', 'Face Amount', 'Beneficiary', 'Contact'],
          rows: 6
        })}
      </div>`);
    }
  }

  addBlankWorkbookPages() {
    // Renders the entire memoir as a printable workbook with prompts and blank space.
    const partOne = [
      { title: 'About Me', prompts: ['Full Name', 'Date of Birth', 'Birthplace', 'Current City'] },
      { title: 'My Life Timeline', prompts: ['Year — Event', 'Year — Event', 'Year — Event', 'Year — Event', 'Year — Event', 'Year — Event', 'Year — Event', 'Year — Event'] }
    ];
    for (const section of partOne) {
      this.pages.push(this.renderBlankPage('Part 1: About Me', section.title, section.prompts));
    }

    const partTwo = [
      'Childhood & Early Years', 'Education & Coming of Age', 'Career & Calling',
      'Love & Relationships', 'Family & Parenthood', 'Friendships & Community',
      'Travels & Adventures', 'Challenges & Resilience', 'Joys & Proudest Moments',
      'Wisdom & Life Lessons', 'Favorite Things'
    ];
    for (const title of partTwo) {
      this.pages.push(this.renderBlankPage('Part 2: My Stories', title));
      this.pages.push(this.renderBlankPage('Part 2: My Stories', `${title} (continued)`));
    }

    const partThree = [
      { title: 'Letter to My Spouse / Partner', salutation: 'My dearest,' },
      { title: 'Letter to My Children', salutation: 'To my beloved children,' },
      { title: 'Letter to My Grandchildren', salutation: 'To my grandchildren,' },
      { title: 'Letter to My Friends', salutation: 'To the friends who shaped my life,' },
      { title: 'A Letter to the World', salutation: 'To anyone who reads these words,' }
    ];
    for (const { title, salutation } of partThree) {
      this.pages.push(`<div class="book-page letter-page">
        <h2 class="section-title">${this.escapeHtml(title)}</h2>
        <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
        <p class="letter-salutation">${this.escapeHtml(salutation)}</p>
        <div class="blank-lines">${this.renderBlankLines(22)}</div>
      </div>`);
    }

    // Part 4 / 5 — blank fill estate workbook
    this.pages.push(this.renderBlankPage('Part 4: My Final Wishes', 'Funeral & Memorial Preferences'));
    this.pages.push(this.renderBlankPage('Part 4: My Final Wishes', 'Burial / Cremation Preferences'));
    this.pages.push(this.renderBlankPage('Part 4: My Final Wishes', 'Music, Readings, Special Requests'));

    this.pages.push(this.renderBlankPage('Part 5: Estate & Legal Affairs', 'Will & Testament'));
    this.pages.push(this.renderBlankPage('Part 5: Estate & Legal Affairs', 'Power of Attorney'));
    this.pages.push(this.renderBlankPage('Part 5: Estate & Legal Affairs', 'Healthcare Directive'));
    this.pages.push(`<div class="book-page"><p class="continued-header">Estate & Legal Affairs</p>
      ${this.renderBlankTable({
        heading: 'Bank Accounts',
        columns: ['Institution', 'Account Type', 'Last 4', 'Online Login Hint', 'Joint Owner'],
        rows: 6
      })}
    </div>`);
    this.pages.push(`<div class="book-page"><p class="continued-header">Estate & Legal Affairs</p>
      ${this.renderBlankTable({
        heading: 'Cryptocurrency Accounts',
        columns: ['Platform / Wallet', 'Asset', 'Account / Wallet Hint', 'Key Storage Location'],
        rows: 6,
        instructions: 'Never write seed phrases or private keys here. Record only where they are stored.'
      })}
    </div>`);
    this.pages.push(`<div class="book-page"><p class="continued-header">Estate & Legal Affairs</p>
      ${this.renderBlankTable({
        heading: 'Life Insurance Policies',
        columns: ['Insurer', 'Policy #', 'Face Amount', 'Beneficiary', 'Contact'],
        rows: 5
      })}
    </div>`);
    this.pages.push(`<div class="book-page"><p class="continued-header">Estate & Legal Affairs</p>
      ${this.renderBlankTable({
        heading: 'Important Contacts',
        columns: ['Role', 'Name', 'Phone', 'Email'],
        rows: 7
      })}
    </div>`);
    this.pages.push(`<div class="book-page"><p class="continued-header">Estate & Legal Affairs</p>
      ${this.renderBlankTable({
        heading: 'Document Locator',
        columns: ['Document', 'Location', 'Notes'],
        rows: 8
      })}
    </div>`);

    this.pages.push(this.renderBlankPage('Part 6: Reflections & Closing', 'My Ethical Will'));
    this.pages.push(this.renderBlankPage('Part 6: Reflections & Closing', 'Things I Want You to Know'));
    this.pages.push(this.renderBlankPage('Part 6: Reflections & Closing', 'Final Words'));
  }

  renderBlankPage(part, title, prompts) {
    return `<div class="book-page">
      <p class="part-number">${this.escapeHtml(part)}</p>
      <h2 class="section-title">${this.escapeHtml(title)}</h2>
      <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
      ${prompts && prompts.length > 0
        ? `<div class="blank-prompts">${prompts.map(p => `<div class="blank-prompt"><span class="blank-prompt-label">${this.escapeHtml(p)}</span><span class="blank-prompt-line"></span></div>`).join('')}</div>`
        : `<div class="blank-lines">${this.renderBlankLines(22)}</div>`}
    </div>`;
  }

  renderBlankLines(count) {
    return Array.from({ length: count }, () => '<div class="blank-line"></div>').join('');
  }

  renderSkippedSectionPage(title, note) {
    return `<div class="book-page">
      <h2 class="section-title">${this.escapeHtml(title)}</h2>
      <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
      ${note ? `<p class="blank-fill-instructions">${this.escapeHtml(note)}</p>` : ''}
      <div class="blank-lines">${this.renderBlankLines(22)}</div>
    </div>`;
  }

  addReflectionsPages() {
    const r = this.data.reflections || {};

    if (r.ethicalWill) {
      this.pages.push(`
        <div class="book-page">
          <h2 class="section-title">My Ethical Will</h2>
          <p class="section-subtitle">Values I Leave Behind</p>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <div class="story-text">${this.formatParagraphs(r.ethicalWill)}</div>
        </div>
      `);
    }

    if (r.thingsToKnow) {
      this.pages.push(`
        <div class="book-page">
          <h2 class="section-title">Things I Want You to Know</h2>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <div class="story-text">${this.formatParagraphs(r.thingsToKnow)}</div>
        </div>
      `);
    }

    if (r.finalWords) {
      this.pages.push(`
        <div class="book-page">
          <h2 class="section-title">Final Words</h2>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <div class="story-text final-words">${this.formatParagraphs(r.finalWords)}</div>
        </div>
      `);
    }
  }

  addBackPage() {
    const name = this.data.coverDesign?.authorDisplayName || this.data.personalInfo?.fullName || '';
    this.pages.push(`
      <div class="book-page back-page">
        <div class="back-page-content">
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <p class="back-dedication">Prepared with love by</p>
          <p class="back-author">${this.escapeHtml(name)}</p>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <p class="back-branding">Created with HEIR.ES</p>
        </div>
      </div>
    `);
  }

  // ── FRONT MATTER ─────────────────────────────────────────────────

  generateDedicationHtml() {
    const text = this.data.personalInfo?.dedicationText || '';
    if (!text) return '';

    return `
      <div class="book-page dedication-page">
        <div class="dedication-content">
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
          <div class="dedication-text">${this.formatParagraphs(text)}</div>
          <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
        </div>
      </div>
    `;
  }

  generateTableOfContentsHtml() {
    // Use dynamically-tracked tocEntries from addPartDivider calls.
    // If no entries were recorded (e.g. preview mode), fall back to static list.
    const entries = this.tocEntries.length > 0
      ? this.tocEntries
      : [{ title: 'Part 1: About Me', pageIndex: 3 }];

    return `
      <div class="book-page toc-page">
        <h2 class="section-title">Table of Contents</h2>
        <div class="gold-divider"><div class="gold-line"></div><div class="gold-diamond"></div><div class="gold-line"></div></div>
        <div class="toc-list">
          ${entries.map(entry => `
            <div class="toc-entry">
              <span class="toc-title">${this.escapeHtml(entry.title)}</span>
              <span class="toc-dots"></span>
              <span class="toc-page-num">${entry.pageIndex + 1}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ── DOCUMENT WRAPPER ─────────────────────────────────────────────

  wrapInDocument(pagesHtml, extraCss = '') {
    return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<style>
  @page {
    size: 8.75in 11.25in;
    margin: 0;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Crimson Text', Georgia, 'Times New Roman', serif;
    color: ${this.theme.text};
    background: #fff;
    font-size: 11pt;
    line-height: 1.6;
  }

  /* Page layout */
  .book-page {
    width: 8.75in;
    height: 11.25in;
    padding: 0.75in 0.75in 0.875in;
    page-break-after: always;
    position: relative;
    overflow: hidden;
  }

  /* Part dividers */
  .part-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    background: linear-gradient(180deg, #fafaf5 0%, #f5f0e0 100%);
  }
  .part-divider-content { text-align: center; }
  .part-number {
    font-size: 10pt;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: ${this.theme.textLight};
    margin-bottom: 8pt;
  }
  .part-title {
    font-size: 24pt;
    font-weight: 700;
    color: ${this.theme.primary};
    margin-bottom: 16pt;
  }

  /* Gold decorative elements */
  .gold-divider {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6pt;
    margin: 14pt 0;
  }
  .gold-line { width: 50pt; height: 1pt; background: ${this.theme.primary}; opacity: 0.4; }
  .gold-diamond { width: 8pt; height: 8pt; background: ${this.theme.primary}; transform: rotate(45deg); opacity: 0.5; }
  .gold-line-h { width: 80pt; height: 2pt; background: ${this.theme.primary}; margin: 0 auto 20pt; opacity: 0.3; }

  /* Section titles */
  .section-title {
    font-size: 18pt;
    font-weight: 700;
    color: ${this.theme.primary};
    text-align: center;
    margin-bottom: 4pt;
  }
  .section-subtitle {
    font-size: 11pt;
    color: ${this.theme.textLight};
    text-align: center;
    margin-bottom: 4pt;
    font-style: italic;
  }
  .continued-header {
    font-size: 10pt;
    color: ${this.theme.textLight};
    font-style: italic;
    margin-bottom: 14pt;
  }

  /* Personal info */
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14pt;
    margin-top: 20pt;
  }
  .info-field { }
  .info-label {
    font-size: 9pt;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${this.theme.textLight};
    margin-bottom: 2pt;
  }
  .info-value {
    font-size: 12pt;
    font-weight: 600;
  }
  .profile-photo-container {
    display: flex;
    justify-content: center;
    margin-top: 24pt;
  }
  .profile-photo {
    width: 3in;
    height: 3in;
    object-fit: cover;
    border-radius: 8pt;
    border: 2pt solid ${this.theme.primary}33;
  }

  /* Timeline */
  .timeline { margin-top: 20pt; }
  .timeline-entry {
    display: flex;
    align-items: flex-start;
    gap: 12pt;
    padding: 8pt 0;
    border-bottom: 1pt solid ${this.theme.primary}15;
  }
  .timeline-year {
    font-weight: 700;
    color: ${this.theme.primary};
    width: 50pt;
    flex-shrink: 0;
    font-size: 12pt;
  }
  .timeline-dot {
    width: 8pt;
    height: 8pt;
    border-radius: 50%;
    background: ${this.theme.primary};
    flex-shrink: 0;
    margin-top: 4pt;
    opacity: 0.5;
  }
  .timeline-event { font-size: 11pt; flex: 1; }

  /* Story text */
  .story-text { margin-top: 16pt; }
  .story-text p { margin-bottom: 10pt; text-indent: 20pt; }
  .story-text p:first-child { text-indent: 0; }

  /* Photos */
  .photo-grid {
    display: flex;
    gap: 12pt;
    margin-top: 20pt;
    justify-content: center;
  }
  .photo-frame { text-align: center; }
  .story-photo {
    max-width: 3in;
    max-height: 2.5in;
    object-fit: cover;
    border-radius: 4pt;
    border: 1pt solid ${this.theme.primary}22;
  }
  .photo-caption {
    font-size: 8pt;
    color: ${this.theme.textLight};
    margin-top: 4pt;
    font-style: italic;
  }

  /* Secondary prompts */
  .secondary-prompts {
    margin-top: 20pt;
    padding-top: 14pt;
    border-top: 1pt solid ${this.theme.primary}20;
  }
  .secondary-prompt { margin-bottom: 12pt; }
  .prompt-question {
    font-size: 10pt;
    font-weight: 600;
    color: ${this.theme.primary};
    margin-bottom: 4pt;
  }
  .prompt-answer {
    font-size: 11pt;
    font-style: italic;
    color: ${this.theme.textLight};
  }

  /* Letters */
  .letter-salutation {
    font-size: 13pt;
    font-style: italic;
    color: ${this.theme.primary};
    margin: 20pt 0 12pt;
  }
  .letter-body { }
  .letter-body p { margin-bottom: 10pt; text-indent: 20pt; }
  .letter-body p:first-child { text-indent: 0; }

  /* Final wishes */
  .wishes-section { margin-bottom: 16pt; }
  .wishes-heading {
    font-size: 12pt;
    font-weight: 700;
    color: ${this.theme.primary};
    margin-bottom: 6pt;
  }
  .wishes-section p {
    font-size: 10pt;
    margin-bottom: 4pt;
  }

  /* Estate tables */
  .estate-section { margin-bottom: 16pt; }
  .estate-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9pt;
    margin-top: 6pt;
  }
  .estate-table th {
    text-align: left;
    padding: 4pt 6pt;
    border-bottom: 1pt solid ${this.theme.primary}40;
    font-weight: 600;
    color: ${this.theme.primary};
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .estate-table td {
    padding: 4pt 6pt;
    border-bottom: 1pt solid ${this.theme.primary}10;
  }
  .blank-fill-table td.blank-fill-cell {
    height: 24pt;
    border: 1pt solid ${this.theme.primary}40;
  }
  .blank-fill-instructions {
    font-size: 9pt;
    font-style: italic;
    color: ${this.theme.textLight};
    margin: 4pt 0 8pt;
  }
  .blank-lines { margin-top: 14pt; }
  .blank-line {
    height: 22pt;
    border-bottom: 1pt solid ${this.theme.primary}40;
  }
  .blank-prompts { margin-top: 16pt; }
  .blank-prompt {
    display: flex;
    align-items: flex-end;
    margin-bottom: 18pt;
  }
  .blank-prompt-label {
    font-size: 10pt;
    color: ${this.theme.textLight};
    min-width: 1.6in;
    margin-right: 8pt;
  }
  .blank-prompt-line {
    flex: 1;
    border-bottom: 1pt solid ${this.theme.primary}40;
    height: 18pt;
  }

  /* Reflections */
  .closing-quote {
    font-size: 12pt;
    font-style: italic;
    color: ${this.theme.textLight};
    text-align: center;
    margin: 20pt 30pt;
    line-height: 1.8;
  }
  .closing-quote cite {
    display: block;
    margin-top: 8pt;
    font-size: 10pt;
    font-style: normal;
  }
  .final-words { font-size: 12pt; }

  /* Dedication */
  .dedication-page {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
  }
  .dedication-content { max-width: 5in; }
  .dedication-text {
    font-size: 13pt;
    font-style: italic;
    line-height: 1.8;
    color: ${this.theme.textLight};
  }
  .dedication-text p { margin-bottom: 10pt; }

  /* Table of contents */
  .toc-list { margin-top: 20pt; }
  .toc-entry {
    display: flex;
    align-items: baseline;
    padding: 8pt 0;
    border-bottom: 1pt dotted ${this.theme.primary}20;
  }
  .toc-title { font-size: 12pt; }
  .toc-dots { flex: 1; }

  /* Back page */
  .back-page {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    background: linear-gradient(180deg, #fafaf5 0%, #f5f0e0 100%);
  }
  .back-page-content { }
  .back-dedication {
    font-size: 11pt;
    color: ${this.theme.textLight};
    font-style: italic;
    margin: 10pt 0 4pt;
  }
  .back-author {
    font-size: 18pt;
    font-weight: 700;
    color: ${this.theme.primary};
    margin-bottom: 10pt;
  }
  .back-branding {
    font-size: 8pt;
    color: ${this.theme.textLight};
    letter-spacing: 0.15em;
    text-transform: uppercase;
    margin-top: 30pt;
    opacity: 0.5;
  }

  ${extraCss}
</style>
</head><body>
${pagesHtml}
</body></html>`;
  }

  // ── HELPERS ──────────────────────────────────────────────────────

  escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Sanitize a URL for use in img src attributes.
   * Only allows https:// and IPFS gateway URLs. Returns empty string for anything else.
   * Also HTML-escapes the URL to prevent attribute injection.
   */
  sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    // Allow only https:// and common IPFS gateway patterns
    if (/^https:\/\//i.test(trimmed)) {
      return this.escapeHtml(trimmed);
    }
    // Reject everything else (javascript:, data:, http://, etc.)
    return '';
  }

  formatParagraphs(text) {
    if (!text) return '';
    return text
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(p => p)
      .map(p => `<p>${this.escapeHtml(p)}</p>`)
      .join('\n');
  }

  splitTextForPages(text, maxCharsPerPage) {
    if (!text || text.length <= maxCharsPerPage) return [text || ''];
    const chunks = [];
    const paragraphs = text.split(/\n\n+/);
    let current = '';

    for (const para of paragraphs) {
      if (current.length + para.length > maxCharsPerPage && current.length > 0) {
        chunks.push(current);
        current = para;
      } else {
        current += (current ? '\n\n' : '') + para;
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }
}

export default { MemoirBookHtmlGenerator };
