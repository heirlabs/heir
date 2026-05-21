# Actuarial Stack: AI-Driven Mortality & Risk Modeling

## Overview

The HEIR Actuarial Stack replaces static life tables with dynamic, real-time risk modeling powered by the Morbid X402 Protocol. This system enables intelligent inheritance planning, dynamic premium calculations, and automated portfolio adjustments based on predicted life expectancy.

## Core Components

### 1. The Morbid AI Risk Engine

The core actuarial engine uses machine learning trained on:

**Traditional Data Sources:**
- Age, gender, location, occupation
- Family medical history
- Existing health conditions
- Lifestyle factors (smoking, alcohol)

**Modern Data Sources (Opt-in):**
- Wearable telemetry (heart rate variability, activity levels, sleep patterns)
- Purchasing habits (health food vs. junk food delivery frequency)
- Social graph stress indicators
- Environmental factors (air quality, climate)

#### Key Capabilities

**Micro-Life Pricing:**
Calculates the cost of insuring a specific individual for a specific timeframe.

```
Example: "Cost to insure a 40-year-old developer for the next 24 hours"
Input: { age: 40, occupation: "software_developer", health_score: 78 }
Output: { daily_premium: 0.12, annual_premium: 43.80, risk_class: 3 }
```

**Dynamic Premium Adjustment:**
Premiums adjust monthly based on observed behavior:
- "Gym streak detected: Premium -2%"
- "Sleep quality improved: Premium -1.5%"
- "Smoking detected: Premium +15%"

### 2. Coverage Domains

The Actuarial Stack supports three X402 coverage types:

#### A. Life & Health (Heart Domain)

**Metric:** Probability of Death (PoD) over time period $t$

**Use Cases:**
- Determining required collateral for Life Settlements (selling life insurance policies)
- Calculating "Burn Rate" for retirement DAOs
- Setting dead man's switch verification intervals
- Adjusting inheritance vault release schedules

**Calculation Formula:**
```
PoD(t) = BaseRate(age, gender) × HealthMultiplier × LifestyleMultiplier × EnvironmentFactor
```

#### B. Property & Assets (Building Domain)

**Metric:** Probability of Loss (PoL) for physical and digital assets

**Use Cases:**
- IoT-enhanced coverage for physical estate awaiting probate
- Automatic claim triggers when sensors detect damage (leak, fire, theft)
- Adjusting insurance coverage during probate period
- Property value preservation during estate settlement

**Implementation:**
```solidity
contract PropertyRiskOracle {
    struct AssetRisk {
        uint256 assetId;
        uint256 probabilityOfLoss; // basis points (10000 = 100%)
        uint256 estimatedValue;
        uint256 lastAssessment;
        bytes32 sensorDataHash;
    }
    
    function assessRisk(uint256 assetId) external view returns (uint256 riskScore);
    function triggerClaim(uint256 assetId, bytes calldata evidence) external;
}
```

#### C. Digital Asset Custody (Lock Domain)

**Metric:** Key Loss Probability

**Use Cases:**
- Actuarial pricing for Social Recovery services
- Higher fees for users with poor op-sec habits (reused passwords)
- Dynamic pricing for Digital Vault services
- Multi-sig threshold recommendations based on risk profile

**Risk Factors:**
| Factor | Weight | Description |
|--------|--------|-------------|
| Password reuse | +25% | Detected via breach databases |
| No 2FA | +20% | Single factor authentication |
| Hot wallet only | +15% | No cold storage detected |
| Single device | +10% | No backup device configured |
| Good op-sec | -30% | Hardware wallet, 2FA, unique passwords |

### 3. Integration with HEIR Platform

#### Step 1: Data Ingestion (Oracle Layer)

**Input Sources:**
- User connects Apple Health, Fitbit, or other health apps
- Financial data from linked accounts (opt-in)
- Environmental data from location services

**Privacy-Preserving Sanitization:**
Zero-Knowledge Proofs (ZKPs) generate a "Risk Score" without revealing raw medical data to the blockchain:

```
Input: { raw_health_data, lifestyle_data, financial_data }
ZK Circuit: Computes risk_score from inputs
Output: { risk_score: 72, proof: 0x... } // Score only, no raw data exposed
```

#### Step 2: Actuarial Computation (Off-Chain TEE)

**Processing Engine:**
The X402 AI Engine processes the ZK-verified risk score in a Trusted Execution Environment.

**Output - Actuarial Certificate:**
```json
{
  "certificateId": "AC-2024-001234",
  "subject": "0x1234...5678",
  "timestamp": 1705694400,
  "predictions": {
    "predictedLifeExpectancy": 42.5,
    "riskClass": 3,
    "confidenceInterval": [38.2, 47.1]
  },
  "recommendations": {
    "reserveRatio": 0.35,
    "portfolioStrategy": "balanced_growth",
    "reviewInterval": "6_months"
  },
  "signature": "0xabcd...ef01"
}
```

#### Step 3: On-Chain Execution

The inheritance smart contract reads the Actuarial Certificate and adjusts strategy:

```solidity
contract InheritanceVault {
    function adjustStrategy(bytes calldata certificate) external {
        ActuarialCert memory cert = verifyCertificate(certificate);
        
        if (cert.predictedLifeExpectancy < 5 years) {
            // Capital Preservation: Shift to stablecoins
            rebalance(Strategy.CONSERVATIVE);
        } else if (cert.predictedLifeExpectancy > 20 years) {
            // Growth: Shift to ETH/SOL staking
            rebalance(Strategy.AGGRESSIVE);
        } else {
            // Balanced: Mix of yield and stability
            rebalance(Strategy.BALANCED);
        }
    }
}
```

### 4. Portfolio Strategy Recommendations

Based on Predicted Life Expectancy (PLE):

| PLE Range | Strategy | Asset Allocation |
|-----------|----------|------------------|
| < 5 years | Conservative | 80% stablecoins, 20% liquid yield |
| 5-10 years | Moderate | 50% stablecoins, 30% blue chips, 20% yield |
| 10-20 years | Balanced | 30% stablecoins, 40% blue chips, 30% growth |
| > 20 years | Aggressive | 20% stablecoins, 30% blue chips, 50% growth/staking |

## Ethical Framework

### Bias Mitigation

The Actuary Stack explicitly rejects proxy variables for race or protected classes:

**Prohibited Factors:**
- ZIP code (proxy for race/income)
- Name-based ethnicity inference
- Social media profile analysis
- Religious affiliation
- Genetic ancestry data

**Audit Requirements:**
- Quarterly "Bias Audits" on the AI model
- Independent third-party review
- Public disclosure of audit results
- User-accessible explanations for rate changes

**Transparency Commitment:**
Users can see exactly *why* their rate changed:
- "High blood pressure trend detected: +5%"
- "Consistent exercise pattern: -3%"
- "Sleep quality improvement: -2%"

### Data Rights

Users maintain full control over their data:
- **Right to Access:** View all data used in risk calculation
- **Right to Correction:** Dispute inaccurate health data
- **Right to Deletion:** Remove data and recalculate with defaults
- **Right to Portability:** Export data in standard formats

## Technical Specifications

### Model Architecture

**Format:** ONNX (Open Neural Network Exchange) for interoperability

**Computation Environment:**
- Off-chain Trusted Execution Environment (TEE)
- Alternative: ZK-Coprocessor for fully verifiable computation
- Supported TEEs: Intel SGX, AMD SEV, AWS Nitro Enclaves

**Update Frequency:**
- **Monthly:** Routine recalculation with new data
- **Event-Driven:** Immediate recalculation on major life events
  - Diagnosis of significant condition
  - Marriage/divorce
  - Birth of child
  - Job change affecting risk profile

### Smart Contract Integration

```solidity
interface IActuarialOracle {
    struct Certificate {
        address subject;
        uint256 timestamp;
        uint256 predictedLifeExpectancy; // in months
        uint8 riskClass; // 1-10
        uint256 reserveRatio; // basis points
        bytes signature;
    }
    
    function getCertificate(address subject) external view returns (Certificate memory);
    function verifyCertificate(bytes calldata cert) external view returns (bool);
    function requestUpdate(address subject) external returns (bytes32 requestId);
}
```

### API Endpoints

```
POST /api/actuarial/certificate
  - Request new actuarial certificate
  - Requires: ZK-proof of health data
  - Returns: Signed certificate

GET /api/actuarial/certificate/{address}
  - Retrieve existing certificate
  - Returns: Latest certificate or 404

POST /api/actuarial/verify
  - Verify certificate signature
  - Returns: { valid: boolean, expires: timestamp }
```

## Use Cases in Inheritance Planning

### 1. Dynamic Dead Man's Switch

Instead of fixed intervals, the check-in frequency adjusts based on risk:

| Risk Class | Check-in Interval | Grace Period |
|------------|-------------------|--------------|
| 1-2 (Low) | 90 days | 30 days |
| 3-4 | 60 days | 21 days |
| 5-6 | 45 days | 14 days |
| 7-8 | 30 days | 7 days |
| 9-10 (High) | 14 days | 3 days |

### 2. Beneficiary Protection

High-risk situations trigger proactive measures:
- Automatic notification to designated backup contact
- Escrow of critical access credentials
- Pre-authorization of emergency distributions

### 3. Estate Liquidity Planning

PLE influences recommended liquid reserves:
```
Required Liquidity = (Annual Expenses × Years Until PLE) × Safety Factor
Safety Factor = 1 + (Risk Class × 0.05)
```

## Integration with HEIR Calculators

The actuarial data can be used with other HEIR calculators:

```bash
# Use actuarial data in estate planning
python scripts/calculate-shares.py \
  --framework islamic \
  --actuarial-cert AC-2024-001234 \
  --adjust-for-ple
```

## Privacy Considerations

All actuarial calculations use privacy-preserving techniques:

1. **Zero-Knowledge Proofs:** Health data never leaves user's device in raw form
2. **Differential Privacy:** Aggregate statistics cannot identify individuals
3. **Secure Enclaves:** Computation in TEE prevents data exposure
4. **Minimal Data:** Only necessary data points collected

## Regulatory Compliance

The Actuarial Stack is designed for compliance with:
- GDPR (EU data protection)
- HIPAA (US health data)
- CCPA (California privacy)
- Insurance regulations by jurisdiction

## Future Developments

### Roadmap

1. **Phase 1 (Current):** Off-chain computation with on-chain verification
2. **Phase 2:** Fully verifiable ZK-computation
3. **Phase 3:** Decentralized oracle network for actuarial data
4. **Phase 4:** DAO governance of risk models and parameters
