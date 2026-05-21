import { jsPDF } from 'jspdf';

/**
 * Generates a PDF "Intelligent Inheritance Memorandum" that bridges the Smart Contract to the Legal World.
 */
export const generateLegalWrapper = (formData, contractAddress = "PENDING_DEPLOYMENT") => {
  const doc = new jsPDF();
  const date = new Date().toLocaleDateString();
  
  // Styling Helpers
  const centerX = 105;
  let y = 20;
  const lineHeight = 7;
  
  const addText = (text, size = 12, style = 'normal', align = 'left', x = 20) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', style);
    doc.text(text, x, y, { align });
    y += lineHeight;
  };

  const addSection = (title) => {
    y += 5;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(title.toUpperCase(), 20, y);
    y += lineHeight + 2;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
  };

  // --- HEADER ---
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text("INTELLIGENT INHERITANCE MEMORANDUM", centerX, y, { align: 'center' });
  y += 15;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  doc.text("A statement of intent regarding digital assets and smart contract execution.", centerX, y, { align: 'center' });
  y += 20;

  // --- TESTATOR DETAILS ---
  addSection("1. Testator Details");
  addText(`Date of Execution: ${date}`);
  addText(`Jurisdiction: ${formData.jurisdiction?.toUpperCase() || "GLOBAL"}`);
  addText(`Blockchain: ${formData.blockchain === 'evm' ? 'EVM-Compatible' : formData.blockchain === 'ton' ? 'TON' : formData.blockchain || 'Not specified'}`);
  addText(`Owner Wallet Address: ${formData.ownerAddress || "Not specified"}`);
  
  // Multisig ownership details
  const ownership = formData.ownership;
  if (ownership && ownership.mode === 'multisig' && ownership.signers?.length > 0) {
    addText(`Ownership Mode: Multisig (${ownership.threshold}-of-${ownership.signers.length} approvals required)`);
    addText(`Authorized Signers:`);
    ownership.signers.forEach((signer, idx) => {
      const isPrimary = signer.toLowerCase() === formData.ownerAddress?.toLowerCase();
      addText(`  ${idx + 1}. ${signer.slice(0, 10)}...${signer.slice(-8)}${isPrimary ? ' (Primary)' : ''}`);
    });
  } else {
    addText(`Ownership Mode: Single Owner`);
  }
  y += 5;

  // --- INTENT ---
  addSection("2. Declaration of Intent");
  const templateName = formData.inheritanceTemplate?.name || "Custom Rules";
  const intentText = `I, the owner of the wallet address listed above, hereby declare my intent that the digital assets held within or controlled by the Smart Contract (Address: ${contractAddress}) be distributed according to the automated rules encoded therein.`;
  
  const splitIntent = doc.splitTextToSize(intentText, 170);
  doc.text(splitIntent, 20, y);
  y += (splitIntent.length * lineHeight) + 5;

  addText(`Selected Inheritance Framework: ${templateName}`);
  
  // --- BENEFICIARY MAPPING ---
  addSection("3. Beneficiary Identity Mapping");
  doc.setFontSize(10);
  doc.text("The following entities are identified as the intended beneficiaries of the smart contract distributions:", 20, y);
  y += 10;

  const headers = ["Name / Alias", "Relationship", "Wallet / ID"];
  let rowY = y;
  
  doc.setFont('helvetica', 'bold');
  doc.text(headers[0], 20, rowY);
  doc.text(headers[1], 80, rowY);
  doc.text(headers[2], 130, rowY);
  rowY += 8;
  doc.setFont('helvetica', 'normal');

  formData.beneficiaries.forEach(ben => {
    if (rowY > 270) {
      doc.addPage();
      rowY = 20;
    }
    doc.text(ben.name, 20, rowY);
    doc.text(ben.relationship || "Beneficiary", 80, rowY);
    doc.text(ben.address ? `${ben.address.slice(0, 6)}...${ben.address.slice(-4)}` : (ben.email || "Pending"), 130, rowY);
    rowY += 7;
  });
  y = rowY + 10;

  // --- ASSET INVENTORY ---
  addSection("4. Digital Asset Inventory");
  if (formData.assets && formData.assets.length > 0) {
    formData.assets.forEach(asset => {
      addText(`• ${asset.type}: ${asset.name || asset.tokenAddress} (${asset.amount || 'All'})`);
    });
  } else {
    addText("• All assets held by the Smart Contract address at time of execution.");
  }
  y += 5;

  // --- TAX & LEGAL WARNING ---
  addSection("5. Legal & Tax Acknowledgement");
  const legalText = "I understand that this Smart Contract automates technical distribution but does NOT replace a legal Will in many jurisdictions. I acknowledge that my heirs may be liable for Inheritance Tax, Estate Tax, or Capital Gains Tax upon receipt of these assets, depending on their tax residency and the location of the assets. This document serves as evidence of my specific intent to transfer these digital rights.";
  const splitLegal = doc.splitTextToSize(legalText, 170);
  doc.text(splitLegal, 20, y);
  y += (splitLegal.length * lineHeight) + 15;

  // --- SIGNATURE ---
  addText("__________________________", 12, 'normal', 'left', 120);
  addText("Signature of Testator", 12, 'normal', 'left', 120);
  
  // Save
  doc.save("Heir_Protocol_Legal_Memorandum.pdf");
};

