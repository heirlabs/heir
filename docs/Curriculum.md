# VIP Professional Certification Curriculum

**Version:** 2.0 (Comprehensive)  
**Passing Score:** 80%  
**Max Exam Attempts:** 3

This comprehensive curriculum outlines the mandatory training for the **Verified Inheritance Professional (VIP)** certification on the HEIR.ES platform. It includes detailed product tutorials to ensure you can effectively use the platform to serve your clients.

---

## Module 1: Introduction to VIP Professional Program
**Estimated Time:** 15 minutes

### Overview
Overview of the VIP Professional program, responsibilities, and the HEIR.ES ecosystem.

### Content

#### 1. What is a VIP Professional?
A Verified Inheritance Professional (VIP) is a licensed professional (Attorney, CPA, Wealth Manager) who has completed our certification program. As a VIP, you gain access to the **HEIR.ES Pro Suite**, allowing you to:
*   Leverage AI for document drafting and research.
*   Manage end-to-end estate planning for clients.
*   Handle government filings and blockchain assets.
*   Receive verified leads through the Advisor Directory.

#### 2. The Pro Ecosystem
You will be trained on the following core products:
1.  **VIP Copilot:** AI legal and financial assistant.
2.  **Contract Builder:** Smart contract estate planning tool.
3.  **Filing Dashboard:** State registrar integration for LLCs and deeds.
4.  **Advisor Dashboard:** Client CRM and analytics hub.
5.  **SpaceID Integration:** Web3 identity management for trusts.

#### 3. Professional Standards
*   **Review is Mandatory:** You must review ALL AI-generated content.
*   **License Requirement:** You must maintain active professional credentials.
*   **Client Consent:** You must obtain consent for AI-assisted services.

### Knowledge Check
*   **Q:** What is the primary requirement for using AI-generated documents?
    *   **Answer:** Mandatory professional review before client delivery.
*   **Q:** Which dashboard handles client leads?
    *   **Answer:** The Advisor Dashboard.

---

## Module 2: VIP Copilot Mastery
**Estimated Time:** 30 minutes

### Overview
Deep dive into using the AI Copilot for legal research, drafting, and workflow automation.

### Tutorial: Effective Prompting

#### 1. Setting Context
The Copilot works best when you provide specific context. Use the **Context Panel** (Info icon) to set:
*   **Jurisdiction:** e.g., "California", "Singapore", "DIFC".
*   **Client Type:** e.g., "High Net Worth Individual", "Business Owner".

**Example Prompt:**
> "Draft a revocable living trust structure for a client with $5M in real estate and $2M in crypto assets, subject to California probate laws."

#### 2. Supported Actions
*   **Drafting:** "Draft a pour-over will for [Client Name]."
*   **Research:** "Summarize the witness requirements for deeds in Florida."
*   **Checklists:** "Create a funding checklist for a new trust."
*   **Voice Input:** Use the microphone icon for hands-free dictation during client meetings (for note-taking, not live advice).

#### 3. Handling Outputs
*   **Copy/Paste:** Use the copy button to transfer drafts to your document editor.
*   **Clear Chat:** Use the trash icon to reset context between clients to ensure data privacy.

### Pro Tips
*   **Iterative Refinement:** If the first draft isn't perfect, ask the Copilot to "Revise section 3 to include a spendthrift provision."
*   **Disclaimer:** All outputs are marked as DRAFT and must be finalized by you.

### Knowledge Check
*   **Q:** How do you ensure the AI considers specific state laws?
    *   **Answer:** Set the Jurisdiction in the Context Panel or specify it in the prompt.
*   **Q:** Can you use the Copilot for live client legal advice?
    *   **Answer:** No, it is a decision-support tool for *you*, not a replacement for your advice.

---

## Module 3: Contract Builder & Smart Estates
**Estimated Time:** 45 minutes

### Overview
Step-by-step guide to creating hybrid estate plans that bridge traditional law with blockchain technology.

### Tutorial: The 7-Step Workflow

#### Step 1: Blockchain Selection
*   Choose the network (Ethereum, Base, Polygon, etc.) for the smart contract.
*   **Why:** This determines where the "Digital Vault" lives. Cost and security trade-offs apply.

#### Step 2: Assets
*   Input both **On-chain** (Crypto, NFTs) and **Off-chain** (Real Estate, Bank Accounts) assets.
*   **Note:** Off-chain assets are represented legally in the generated PDF, while on-chain assets can be automated.

#### Step 3: Inheritance Template
Select a logic flow:
*   **Standard:** Traditional distribution upon death.
*   **Collaborative:** Multiple signers required (Multisig).
*   **Time-Locked:** Assets release after a set duration.

#### Step 4: Heir Interview
*   Use the AI interviewer to gather family dynamics if you haven't already.
*   **Feature:** Generates a family tree structure automatically.

#### Step 5: Beneficiary Management
*   Add beneficiaries with their **Legal Name** (for the will) and **Wallet Address** (for crypto).
*   Assign percentage shares.

#### Step 6: Dead Man's Switch
*   Configure the **Heartbeat** (how often the client must check in).
*   Set the **Grace Period** (time before assets are distributed).
*   **Critical:** Explain to clients that missing this triggers the contract.

#### Step 7: Review & Generate
*   The system generates two things:
    1.  **Smart Contract Code:** For the blockchain.
    2.  **Legal PDF:** A bridge document linking the contract to the client's identity.
*   **Action:** Review the PDF for legal accuracy in your jurisdiction.

### Knowledge Check
*   **Q:** What two components are generated at the end of the workflow?
    *   **Answer:** Smart Contract Code and a Legal Bridge PDF.
*   **Q:** What does the Dead Man's Switch control?
    *   **Answer:** Automated asset distribution timing if the client becomes unresponsive.

---

## Module 4: Government Filings Dashboard
**Estimated Time:** 20 minutes

### Overview
Managing state-level registrations directly from the HEIR.ES platform.

### Tutorial: Managing Filings

#### 1. Supported Filing Types
*   **Business Formation:** LLCs for asset protection.
*   **Deed Recording:** Transferring real estate into trusts.
*   **Trust Certificates:** Registering trust existence (where required).

#### 2. The Filing Lifecycle
*   **Draft:** You enter data.
*   **Validate:** System checks for common errors (missing dates, signatures).
*   **Submit:** Sent to the state registrar via API integration.
*   **Processing:** Waiting for state response.
*   **Recorded:** Official stamp received.

#### 3. Handling Rejections
*   If a filing status is **Correction Needed**, check the "Rejection Info" panel.
*   It provides the specific field error and a suggested fix.
*   Update the draft and click "Fix & Resubmit".

### Knowledge Check
*   **Q:** What happens after you click "Submit"?
    *   **Answer:** The filing is queued and sent to the state registrar API; you cannot edit it until a result is returned.
*   **Q:** Where do you find the official recorded document?
    *   **Answer:** In the "Result" section of the filing details, once status is 'Recorded'.

---

## Module 5: Advisor Dashboard & CRM
**Estimated Time:** 20 minutes

### Overview
Using the Advisor Dashboard to grow your practice and manage clients.

### Tutorial: Dashboard Features

#### 1. Analytics
*   Track **Profile Views** and **Search Appearances** to gauge your visibility.
*   Monitor **Contact Requests** to respond quickly to new leads.

#### 2. Lead Inbox
*   View incoming requests from users seeking professional help.
*   **Leads** contain: Name, Asset Overview, and specific Help Request.
*   **Action:** Accept to open a secure message channel or Decline.

#### 3. Client Management
*   **Invite Clients:** Send secure onboarding links.
*   **Shared Vaults:** Access client estate plans (read/write permission based on client settings).
*   **Request Reviews:** trigger automated review requests after case completion.

### Knowledge Check
*   **Q:** How can you improve your search ranking?
    *   **Answer:** Complete your profile, verify credentials, and maintain a high response rate.
*   **Q:** Can you see a client's plan before they accept your connection?
    *   **Answer:** No, privacy is default. You gain access only after the connection is established.

---

## Module 6: Web3 Identity (SpaceID)
**Estimated Time:** 15 minutes

### Overview
Setting up digital identities for trusts using SPACE ID domains (e.g., `smith-trust.bnb`).

### Tutorial: Namespace Registration

#### 1. Why Trust Domains?
*   Simplifies crypto transfers (readable names vs. long addresses).
*   Establishes on-chain identity for the trust entity.

#### 2. Registration Process
1.  Navigate to the **Trust Namespace** card in the Contract Builder or Dashboard.
2.  **Search:** Enter a desired name (e.g., "doe-family-trust").
3.  **Select Chain:** Choose BNB Chain or Arbitrum.
4.  **Register:** If available, proceed to payment (crypto wallet required).
5.  **Set Primary:** Check "Set as Primary Name" to make this the default display name for the trust's wallet.

#### 3. Management
*   You can manage records (add avatar, social links) via the external SPACE ID dashboard, linked from the card.

### Knowledge Check
*   **Q:** What is the benefit of a Trust Namespace?
    *   **Answer:** It replaces complex wallet addresses with human-readable names.
*   **Q:** Who owns the domain?
    *   **Answer:** The Smart Contract (Trust) owns the domain, not you personally.

---

## Module 7: Compliance, Ethics & Security
**Estimated Time:** 25 minutes

### Overview
Critical obligations for protecting client data and maintaining professional standards.

### Content

#### 1. Data Privacy
*   **Data Minimization:** Do not put full SSNs into the AI chat. Use placeholders like `[SSN]` or `[Account Number]`.
*   **Encryption:** Explain to clients that their "Vault" is encrypted with their PIN. You cannot recover it if they lose it (unless you are a designated recovery contact).

#### 2. Ethical Obligations
*   **Competence:** You must understand the tools you use. Do not use the Smart Contract features if you cannot explain the risks (bugs, key loss) to the client.
*   **Supervision:** You are the "human in the loop." AI errors are your errors if you fail to catch them.

#### 3. Client Disclosures
*   You must disclose that:
    1.  AI is used for drafting/research.
    2.  Smart contracts are experimental technology.
    3.  Digital assets have specific risks (volatility, hacking).

### Knowledge Check
*   **Q:** If a client loses their PIN and has no recovery set up, can you reset it?
    *   **Answer:** No, the architecture is non-custodial for maximum security.
*   **Q:** Who is liable for a drafting error in a will generated by the Copilot?
    *   **Answer:** The VIP Professional who reviewed (or failed to review) and delivered the document.

---

## Final Exam

To earn your **VIP Badge**, you must pass the final exam covering these 7 modules.

*   **Format:** 10 Multiple Choice Questions
*   **Time Limit:** 30 Minutes
*   **Passing Score:** 80%

Good luck, and welcome to the future of estate planning.
