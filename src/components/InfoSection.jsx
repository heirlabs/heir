import React from 'react';

const InfoSection = ({ mode }) => {
    const getInfo = (m) => {
        switch (m) {
            case 'secular':
                return [
                    { title: 'Asset Tokenization', desc: 'Real-world assets are converted into digital tokens on the blockchain.' },
                    { title: 'Smart Will Creation', desc: 'You define beneficiaries and conditions in a legally binding smart contract.' },
                    { title: 'Automated Execution', desc: 'Upon verification of death, assets are instantly transferred without probate.' }
                ];
            case 'islamic':
                return [
                    { title: 'Fara\'id Calculation', desc: 'The system automatically calculates shares based on Quranic injunctions.' },
                    { title: 'Debt Settlement', desc: 'Prioritizes clearing debts and funeral expenses before distribution.' },
                    { title: 'Immutable Distribution', desc: 'Ensures heirs receive their exact rights without dispute or delay.' }
                ];
            case 'jewish':
                return [
                    { title: 'Shtar Chatzi Zachar', desc: 'Implements the "Half Male Share" mechanism to validate bequests.' },
                    { title: 'Halachic Compliance', desc: 'Ensures the will is valid under Jewish law while meeting civil requirements.' },
                    { title: 'Rabbinic Oversight', desc: 'Optional integration with Rabbinical courts for dispute resolution.' }
                ];
            case 'civil':
                return [
                    { title: 'Forced Heirship Checks', desc: 'Automatically reserves the required portion of the estate for protected heirs.' },
                    { title: 'Disposable Quota', desc: 'Calculates the freely disposable portion you can bequeath to others.' },
                    { title: 'Jurisdiction Compliance', desc: 'Adapts to the specific civil code of your country (e.g., France, Germany).' }
                ];
            case 'common':
                return [
                    { title: 'Testamentary Freedom', desc: 'Full control to distribute assets to any individual or organization.' },
                    { title: 'Trust Formation', desc: 'Easily establish testamentary trusts for minor children or specific purposes.' },
                    { title: 'Executor Designation', desc: 'Appoint digital executors to manage the distribution process.' }
                ];
            case 'hindu':
                return [
                    { title: 'Class I & II Heirs', desc: 'Automatically identifies and prioritizes heirs according to the Hindu Succession Act.' },
                    { title: 'HUF Partition', desc: 'Facilitates the partition of Hindu Undivided Family assets.' },
                    { title: 'Equal Rights', desc: 'Ensures equal coparcenary rights for daughters as per modern amendments.' }
                ];
            case 'chinese':
                return [
                    { title: 'Family Trust', desc: 'Establishes a structure to keep wealth within the family lineage.' },
                    { title: 'Filial Piety', desc: 'Provisions for the care of elderly parents and ancestor worship.' },
                    { title: 'Harmonious Division', desc: 'Focuses on equitable distribution to maintain family harmony.' }
                ];
            case 'japanese':
                return [
                    { title: 'Ie Succession', desc: 'Preserves the continuity of the household and family name.' },
                    { title: 'Ancestral Assets', desc: 'Special handling for family altars, graves, and genealogical records.' },
                    { title: 'Primogeniture Options', desc: 'Customizable options to favor the head of the household if desired.' }
                ];
            case 'african':
                return [
                    { title: 'Ubuntu Principles', desc: 'Emphasizes community welfare and collective family decision making.' },
                    { title: 'Family Council', desc: 'Empowers a designated family council to oversee distribution.' },
                    { title: 'Customary Law', desc: 'Respects specific tribal or regional customary inheritance practices.' }
                ];
            case 'indigenous':
                return [
                    { title: 'Custodianship', desc: 'Transfers responsibility for land and culture rather than ownership.' },
                    { title: 'Communal Benefit', desc: 'Ensures assets benefit the broader community and future generations.' },
                    { title: 'Oral Tradition', desc: 'Integrates oral wills and video testimonies as valid instructions.' }
                ];
            case 'christian':
                return [
                    { title: 'Biblical Stewardship', desc: 'Views wealth as a trust from God to be managed wisely.' },
                    { title: 'Tithing & Charity', desc: 'Facilitates bequests to churches and charitable organizations.' },
                    { title: 'Family Provision', desc: 'Ensures family members are provided for according to 1 Timothy 5:8.' }
                ];
            default:
                return [];
        }
    };

    const steps = getInfo(mode);

    return (
        <>
            {steps.map((step, index) => (
                <section
                    key={index}
                    className="info-step"
                    style={{
                        height: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: index % 2 === 0 ? 'flex-end' : 'flex-start',
                        padding: '0 10%'
                    }}
                >
                    <div className="step-content" style={{ maxWidth: '400px', background: 'var(--color-surface-strong)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                        <div className="step-number" style={{ fontSize: '4rem', color: '#d4af37', opacity: 0.3, fontFamily: 'Playfair Display' }}>0{index + 1}</div>
                        <h3 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--color-text)' }}>{step.title}</h3>
                        <p style={{ fontSize: '1.1rem', lineHeight: '1.6', color: 'var(--color-text-muted)' }}>{step.desc}</p>
                    </div>
                </section>
            ))}
        </>
    );
};

export default InfoSection;
